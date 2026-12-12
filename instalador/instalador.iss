; Instalador do Impstudio × MULTICHAT (plugin do OBS Studio)
; Desenvolvido pelo Impstudio através de codificação de IA
#ifndef Versao
  #define Versao "1.0.0"
#endif
#ifndef Origem
  #define Origem "..\release\plugin-multichat-manoimp"
#endif

[Setup]
AppId={{6B3E2F7A-4C1D-4E8B-9A57-1F0D2C3B4A51}
AppName=Impstudio × MULTICHAT
AppVersion={#Versao}
AppVerName=Impstudio × MULTICHAT {#Versao}
AppPublisher=Impstudio
AppPublisherURL=https://github.com/manoimp/plugin-multichat-manoimp-stream
AppSupportURL=https://github.com/manoimp/plugin-multichat-manoimp-stream/issues
AppComments=Desenvolvido pelo Impstudio através de codificação de IA
VersionInfoCompany=Impstudio
VersionInfoDescription=Impstudio × MULTICHAT - plugin do OBS Studio
VersionInfoCopyright=Impstudio - Desenvolvido pelo Impstudio através de codificação de IA
DefaultDirName={commonappdata}\obs-studio\plugins\plugin-multichat-manoimp
DisableDirPage=yes
DisableProgramGroupPage=yes
PrivilegesRequired=admin
CloseApplications=force
CloseApplicationsFilter=*.exe,*.dll
RestartApplications=no
OutputDir=..\installer-out
OutputBaseFilename=Impstudio-MULTICHAT-{#Versao}-Instalador
Compression=lzma2/ultra
SolidCompression=yes
WizardStyle=modern
UninstallDisplayName=Impstudio × MULTICHAT (plugin do OBS)
ArchitecturesAllowed=x64compatible
ArchitecturesInstallIn64BitMode=x64compatible

[Languages]
Name: "ptbr"; MessagesFile: "compiler:Languages\BrazilianPortuguese.isl"

[Messages]
ptbr.WelcomeLabel2=Isto vai instalar o [name/ver] no OBS Studio.%n%nChat da Twitch, YouTube e Kick + doações do Streamlabs, StreamElements e LivePix num lugar só.%n%nFeche o OBS antes de continuar.%n%nDesenvolvido pelo Impstudio através de codificação de IA.
ptbr.FinishedLabel=Pronto! Abra o OBS e procure:%n%n• Docas → Impstudio × MULTICHAT%n• Fontes → + → Impstudio × MULTICHAT (overlay)%n• Ferramentas → Impstudio × MULTICHAT%n%nDesenvolvido pelo Impstudio através de codificação de IA.

[Files]
Source: "{#Origem}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Run]
Filename: "{commonpf64}\obs-studio\bin\64bit\obs64.exe"; WorkingDir: "{commonpf64}\obs-studio\bin\64bit"; Description: "Abrir o OBS agora"; Flags: nowait postinstall skipifsilent shellexec; Check: FileExists(ExpandConstant('{commonpf64}\obs-studio\bin\64bit\obs64.exe'))

[UninstallDelete]
Type: filesandordirs; Name: "{app}"
