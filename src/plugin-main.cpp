/*
Impstudio × MULTICHAT — plugin do OBS Studio
Desenvolvido pelo Impstudio através de codificação de IA.

Junta o chat da Twitch, do YouTube e da Kick (e as doações do Streamlabs, StreamElements e LivePix)
num lugar só. O plugin:
  1. liga o servidor do multichat (data/servidor) junto com o OBS e desliga quando o OBS fecha;
  2. cria a doca "Impstudio × MULTICHAT" (controle: fixar e esconder mensagens);
  3. registra a fonte "Impstudio × MULTICHAT (overlay)" (chat, mensagem fixada e alertas na live);
  4. adiciona o menu Ferramentas → Impstudio × MULTICHAT.

This program is free software; you can redistribute it and/or modify it under the terms of the
GNU General Public License as published by the Free Software Foundation; either version 2 of the
License, or (at your option) any later version.
*/

#include <obs-module.h>
#include <obs-frontend-api.h>
#include <plugin-support.h>
#include <util/platform.h>
#include <util/bmem.h>

#include <QMainWindow>
#include <QMessageBox>
#include <QDesktopServices>
#include <QUrl>
#include <QTimer>
#include <QPointer>

#include "browser-panel.hpp"

#include <string>

#ifdef _WIN32
#define WIN32_LEAN_AND_MEAN
#include <winsock2.h>
#include <ws2tcpip.h>
#include <windows.h>
#endif

OBS_DECLARE_MODULE()
OBS_MODULE_USE_DEFAULT_LOCALE(PLUGIN_NAME, "pt-BR")

#define PORTA 8815
#define BASE_URL "http://127.0.0.1:8815"
#define DOCA_ID "manoimp_multichat_doca"
#define CREDITO "Desenvolvido pelo Impstudio através de codificação de IA"

static QCef *g_cef = nullptr;
static QPointer<QCefWidget> g_doca;

/* ------------------------------------------------------------------ servidor (Node) */
#ifdef _WIN32
static HANDLE g_job = nullptr;
static PROCESS_INFORMATION g_proc = {};

static std::wstring largo(const std::string &s)
{
	wchar_t *w = nullptr;
	os_utf8_to_wcs_ptr(s.c_str(), s.size(), &w);
	std::wstring r = w ? w : L"";
	bfree(w);
	return r;
}

static bool porta_aberta(void)
{
	WSADATA wsa;
	WSAStartup(MAKEWORD(2, 2), &wsa);
	SOCKET s = socket(AF_INET, SOCK_STREAM, IPPROTO_TCP);
	sockaddr_in a = {};
	a.sin_family = AF_INET;
	a.sin_port = htons(PORTA);
	inet_pton(AF_INET, "127.0.0.1", &a.sin_addr);
	bool ok = connect(s, (sockaddr *)&a, sizeof(a)) == 0;
	closesocket(s);
	WSACleanup();
	return ok;
}

static void iniciar_servidor(void)
{
	if (porta_aberta()) {
		obs_log(LOG_INFO, "servidor do multichat já estava rodando na porta %d", PORTA);
		return;
	}
	char *dir = obs_module_file("servidor");
	char *dados = obs_module_config_path("");
	if (!dir || !dados) {
		obs_log(LOG_ERROR, "pasta do servidor não encontrada");
		bfree(dir);
		bfree(dados);
		return;
	}
	os_mkdirs(dados);
	std::string pasta = dir;
	std::string cmd = "\"" + pasta + "/node.exe\" \"" + pasta + "/server.js\" --dados \"" + std::string(dados) + "\"";
	bfree(dir);
	bfree(dados);

	// job: se o OBS fechar (ou travar), o Windows derruba o servidor junto
	g_job = CreateJobObjectW(nullptr, nullptr);
	JOBOBJECT_EXTENDED_LIMIT_INFORMATION lim = {};
	lim.BasicLimitInformation.LimitFlags = JOB_OBJECT_LIMIT_KILL_ON_JOB_CLOSE;
	SetInformationJobObject(g_job, JobObjectExtendedLimitInformation, &lim, sizeof(lim));

	STARTUPINFOW si = {};
	si.cb = sizeof(si);
	std::wstring wcmd = largo(cmd);
	std::wstring wdir = largo(pasta);
	if (!CreateProcessW(nullptr, wcmd.data(), nullptr, nullptr, FALSE, CREATE_NO_WINDOW | CREATE_SUSPENDED,
			    nullptr, wdir.c_str(), &si, &g_proc)) {
		obs_log(LOG_ERROR, "não consegui iniciar o servidor (erro %lu)", GetLastError());
		return;
	}
	AssignProcessToJobObject(g_job, g_proc.hProcess);
	ResumeThread(g_proc.hThread);
	// as fontes do OBS abrem logo depois: espera a porta responder (até 3 s) para nenhuma tela nascer em branco
	for (int i = 0; i < 60 && !porta_aberta(); i++)
		Sleep(50);
	obs_log(LOG_INFO, "servidor do multichat iniciado (pid %lu)", g_proc.dwProcessId);
}

static void parar_servidor(void)
{
	if (g_proc.hProcess) {
		TerminateProcess(g_proc.hProcess, 0);
		CloseHandle(g_proc.hThread);
		CloseHandle(g_proc.hProcess);
		g_proc = {};
	}
	if (g_job) {
		CloseHandle(g_job);
		g_job = nullptr;
	}
}
#else
static bool porta_aberta(void) { return true; }
static void iniciar_servidor(void) {}
static void parar_servidor(void) {}
#endif

/* ------------------------------------------------------------------ doca */
#ifdef _WIN32
static BOOL CALLBACK achar_navegador(HWND h, LPARAM destino)
{
	wchar_t classe[64] = {};
	GetClassNameW(h, classe, 63);
	if (wcscmp(classe, L"CefBrowserWindow") != 0)
		return TRUE;
	*reinterpret_cast<HWND *>(destino) = h;
	return FALSE;
}

/* Ao encaixar a doca, a janela do navegador pode nascer deslocada dentro dela. O obs-browser só ajusta o tamanho
   (SWP_NOMOVE), nunca a posição: a doca ficava desenhada fora do lugar. Aqui ela volta para o canto (0,0). */
static void alinhar_doca(void)
{
	if (!g_doca || !g_doca->isVisible())
		return;
	HWND nav = nullptr;
	EnumChildWindows(reinterpret_cast<HWND>(g_doca->winId()), achar_navegador, reinterpret_cast<LPARAM>(&nav));
	HWND pai = nav ? GetParent(nav) : nullptr;
	if (!pai)
		return;
	RECT r = {};
	POINT canto = {0, 0};
	GetWindowRect(nav, &r);
	ClientToScreen(pai, &canto);
	if (r.left == canto.x && r.top == canto.y)
		return;
	SetWindowPos(nav, nullptr, 0, 0, 0, 0,
		     SWP_NOSIZE | SWP_NOZORDER | SWP_NOOWNERZORDER | SWP_NOACTIVATE | SWP_ASYNCWINDOWPOS);
	obs_log(LOG_INFO, "doca realinhada (estava %ld,%ld fora do lugar)", r.left - canto.x, r.top - canto.y);
}
#endif

static void criar_doca(void)
{
	if (g_doca)
		return;
	if (!g_cef) {
		g_cef = obs_browser_init_panel();
		if (!g_cef) {
			obs_log(LOG_ERROR, "obs-browser indisponível: sem doca");
			return;
		}
		g_cef->init_browser();
		g_cef->wait_for_browser_init();
	}
	auto *janela = static_cast<QMainWindow *>(obs_frontend_get_main_window());
	g_doca = g_cef->create_widget(janela, BASE_URL "/doca");
	g_doca->setMinimumSize(320, 360);
	obs_frontend_add_dock_by_id(DOCA_ID, obs_module_text("Doca.Titulo"), g_doca.data());
#ifdef _WIN32
	auto *vigia = new QTimer(g_doca);
	QObject::connect(vigia, &QTimer::timeout, []() { alinhar_doca(); });
	vigia->start(400);
#endif
}

// espera o servidor subir (até ~6 s) antes de abrir a doca, sem travar o OBS
static void criar_doca_quando_pronto(int tentativas)
{
	if (porta_aberta() || tentativas <= 0) {
		criar_doca();
		return;
	}
	QTimer::singleShot(200, [tentativas]() { criar_doca_quando_pronto(tentativas - 1); });
}

static void ao_evento(enum obs_frontend_event ev, void *)
{
	if (ev == OBS_FRONTEND_EVENT_FINISHED_LOADING)
		criar_doca_quando_pronto(30);
}

/* ------------------------------------------------------------------ menu Ferramentas */
static void menu_recarregar(void *)
{
	if (!porta_aberta()) {
		parar_servidor();
		iniciar_servidor();
	}
	QTimer::singleShot(800, []() {
		if (g_doca)
			g_doca->reloadPage();
	});
}

static void menu_abrir_navegador(void *)
{
	QDesktopServices::openUrl(QUrl(BASE_URL "/doca"));
}

static void menu_pasta_config(void *)
{
	char *dados = obs_module_config_path("");
	if (dados) {
		QDesktopServices::openUrl(QUrl::fromLocalFile(QString::fromUtf8(dados)));
		bfree(dados);
	}
}

static void menu_sobre(void *)
{
	QMessageBox::about(static_cast<QWidget *>(obs_frontend_get_main_window()), "Impstudio × MULTICHAT",
			   QString::fromUtf8("<b>Impstudio × MULTICHAT</b> v%1<br><br>"
					     "Chat da Twitch, YouTube e Kick + doações do Streamlabs, "
					     "StreamElements e LivePix num lugar só.<br><br>"
					     "Doca: <b>Docas → Impstudio × MULTICHAT</b><br>"
					     "Overlay: <b>Fontes → + → Impstudio × MULTICHAT (overlay)</b><br><br>"
					     "<i>" CREDITO "</i><br>"
					     "<a href='https://github.com/manoimp/plugin-multichat-manoimp-stream'>"
					     "github.com/manoimp/plugin-multichat-manoimp-stream</a>")
				   .arg(QString::fromUtf8(PLUGIN_VERSION)));
}

/* ------------------------------------------------------------------ fonte "Impstudio × MULTICHAT (overlay)"
   Embrulha uma Fonte de Navegador privada apontando para o overlay do servidor. */
struct overlay_src {
	obs_source_t *self;
	obs_source_t *nav;
	uint32_t largura, altura;
};

static std::string url_overlay(obs_data_t *s)
{
	const char *modo = obs_data_get_string(s, "modo");
	std::string url = BASE_URL "/overlay";
	if (modo && strcmp(modo, "chat") == 0)
		url += "?so=chat";
	else if (modo && strcmp(modo, "fixada") == 0)
		url += "?so=fixada";
	auto junta = [&url](const std::string &par) { url += (url.find('?') == std::string::npos ? "?" : "&") + par; };
	int sumir = (int)obs_data_get_int(s, "sumir");
	if (sumir > 0)
		junta("sumir=" + std::to_string(sumir));
	const char *estilo = obs_data_get_string(s, "estilo");
	if (estilo && strcmp(estilo, "compacto") == 0) {
		junta("estilo=compacto");
		junta("letra=" + std::to_string((int)obs_data_get_int(s, "letra")));
	} else if (estilo && strcmp(estilo, "cartao") == 0) {
		junta("estilo=cartao");
	}
	return url;
}

static void overlay_aplicar(overlay_src *o, obs_data_t *s)
{
	o->largura = (uint32_t)obs_data_get_int(s, "largura");
	o->altura = (uint32_t)obs_data_get_int(s, "altura");
	obs_data_t *b = obs_data_create();
	obs_data_set_string(b, "url", url_overlay(s).c_str());
	obs_data_set_int(b, "width", o->largura);
	obs_data_set_int(b, "height", o->altura);
	obs_data_set_string(b, "css", "body { background-color: rgba(0,0,0,0); margin: 0; overflow: hidden; }");
	obs_data_set_bool(b, "shutdown", false);
	obs_data_set_bool(b, "restart_when_active", false);
	if (o->nav)
		obs_source_update(o->nav, b);
	else
		o->nav = obs_source_create_private("browser_source", "manoimp-multichat-navegador", b);
	obs_data_release(b);
}

static const char *overlay_nome(void *)
{
	return obs_module_text("Fonte.Nome");
}

static void *overlay_criar(obs_data_t *s, obs_source_t *self)
{
	auto *o = new overlay_src{self, nullptr, 1920, 1080};
	overlay_aplicar(o, s);
	return o;
}

static void overlay_destruir(void *d)
{
	auto *o = static_cast<overlay_src *>(d);
	obs_source_release(o->nav);
	delete o;
}

static void overlay_update(void *d, obs_data_t *s)
{
	overlay_aplicar(static_cast<overlay_src *>(d), s);
}

static void overlay_padroes(obs_data_t *s)
{
	obs_data_set_default_string(s, "modo", "completo");
	obs_data_set_default_int(s, "largura", 1920);
	obs_data_set_default_int(s, "altura", 1080);
	obs_data_set_default_int(s, "sumir", 0);
	obs_data_set_default_string(s, "estilo", "baloes");
	obs_data_set_default_int(s, "letra", 16);
}

static obs_properties_t *overlay_props(void *)
{
	obs_properties_t *p = obs_properties_create();
	obs_property_t *m = obs_properties_add_list(p, "modo", obs_module_text("Fonte.Modo"), OBS_COMBO_TYPE_LIST,
						    OBS_COMBO_FORMAT_STRING);
	obs_property_list_add_string(m, obs_module_text("Fonte.Modo.Completo"), "completo");
	obs_property_list_add_string(m, obs_module_text("Fonte.Modo.Chat"), "chat");
	obs_property_list_add_string(m, obs_module_text("Fonte.Modo.Fixada"), "fixada");
	obs_property_t *e = obs_properties_add_list(p, "estilo", obs_module_text("Fonte.Estilo"), OBS_COMBO_TYPE_LIST,
						    OBS_COMBO_FORMAT_STRING);
	obs_property_list_add_string(e, obs_module_text("Fonte.Estilo.Baloes"), "baloes");
	obs_property_list_add_string(e, obs_module_text("Fonte.Estilo.Compacto"), "compacto");
	obs_property_list_add_string(e, obs_module_text("Fonte.Estilo.Cartao"), "cartao");
	obs_properties_add_int_slider(p, "letra", obs_module_text("Fonte.Letra"), 10, 40, 1);
	obs_properties_add_int(p, "largura", obs_module_text("Fonte.Largura"), 100, 7680, 10);
	obs_properties_add_int(p, "altura", obs_module_text("Fonte.Altura"), 100, 4320, 10);
	obs_properties_add_int(p, "sumir", obs_module_text("Fonte.Sumir"), 0, 600, 5);
	obs_properties_add_text(p, "credito", CREDITO, OBS_TEXT_INFO);
	return p;
}

static uint32_t overlay_largura(void *d)
{
	return static_cast<overlay_src *>(d)->largura;
}
static uint32_t overlay_altura(void *d)
{
	return static_cast<overlay_src *>(d)->altura;
}

static void overlay_render(void *d, gs_effect_t *)
{
	auto *o = static_cast<overlay_src *>(d);
	if (o->nav)
		obs_source_video_render(o->nav);
}

static void overlay_enum_ativos(void *d, obs_source_enum_proc_t cb, void *param)
{
	auto *o = static_cast<overlay_src *>(d);
	if (o->nav)
		cb(o->self, o->nav, param);
}

static void overlay_show(void *d)
{
	auto *o = static_cast<overlay_src *>(d);
	if (o->nav)
		obs_source_inc_showing(o->nav);
}
static void overlay_hide(void *d)
{
	auto *o = static_cast<overlay_src *>(d);
	if (o->nav)
		obs_source_dec_showing(o->nav);
}
static void overlay_activate(void *d)
{
	auto *o = static_cast<overlay_src *>(d);
	if (o->nav)
		obs_source_inc_active(o->nav);
}
static void overlay_deactivate(void *d)
{
	auto *o = static_cast<overlay_src *>(d);
	if (o->nav)
		obs_source_dec_active(o->nav);
}

static void registrar_fonte(void)
{
	obs_source_info info = {};
	info.id = "manoimp_multichat_overlay";
	info.type = OBS_SOURCE_TYPE_INPUT;
	info.output_flags = OBS_SOURCE_VIDEO | OBS_SOURCE_CUSTOM_DRAW | OBS_SOURCE_DO_NOT_DUPLICATE;
	info.icon_type = OBS_ICON_TYPE_BROWSER;
	info.get_name = overlay_nome;
	info.create = overlay_criar;
	info.destroy = overlay_destruir;
	info.update = overlay_update;
	info.get_defaults = overlay_padroes;
	info.get_properties = overlay_props;
	info.get_width = overlay_largura;
	info.get_height = overlay_altura;
	info.video_render = overlay_render;
	info.enum_active_sources = overlay_enum_ativos;
	info.show = overlay_show;
	info.hide = overlay_hide;
	info.activate = overlay_activate;
	info.deactivate = overlay_deactivate;
	obs_register_source(&info);
}

/* ------------------------------------------------------------------ ciclo de vida */
bool obs_module_load(void)
{
	iniciar_servidor();
	registrar_fonte();
	obs_frontend_add_event_callback(ao_evento, nullptr);
	obs_frontend_add_tools_menu_item(obs_module_text("Menu.Recarregar"), menu_recarregar, nullptr);
	obs_frontend_add_tools_menu_item(obs_module_text("Menu.Navegador"), menu_abrir_navegador, nullptr);
	obs_frontend_add_tools_menu_item(obs_module_text("Menu.Pasta"), menu_pasta_config, nullptr);
	obs_frontend_add_tools_menu_item(obs_module_text("Menu.Sobre"), menu_sobre, nullptr);
	obs_log(LOG_INFO, "Impstudio × MULTICHAT carregado (versão %s) - " CREDITO, PLUGIN_VERSION);
	return true;
}

void obs_module_unload(void)
{
	obs_frontend_remove_event_callback(ao_evento, nullptr);
	parar_servidor();
	obs_log(LOG_INFO, "Impstudio × MULTICHAT descarregado");
}

const char *obs_module_name(void)
{
	return "Impstudio × MULTICHAT";
}

const char *obs_module_description(void)
{
	return "Chat da Twitch, YouTube e Kick + doações num lugar só. " CREDITO ".";
}
