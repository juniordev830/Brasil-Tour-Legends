# Android local — Brazil Cycling Legends

## Arquitetura

```mermaid
flowchart LR
    JS["Atlas e modo tático"] --> Stage["Seleção e cópia dos assets"]
    Stage --> APK["APK debug"]
    APK --> Loader["WebViewAssetLoader HTTPS local"]
    Loader --> WV["WebView / DOM storage / WebGL"]
    WV --> Player["Controles e corrida offline"]
```

O empacotamento aproveita o código do jogo e todos os dados de percursos já presentes no repositório. A origem Android é `https://appassets.androidplatform.net/assets/`; não é um servidor remoto. A aplicação não usa bridge JavaScript nativa, acesso a arquivos/conteúdo Android, HTTP claro, geolocalização ou permissão INTERNET. Apenas GET para assets locais e navegação na origem reservada são aceitos; links de referência externos ficam bloqueados na aplicação, continuam acessíveis na versão web. Não há service worker no APK; seus arquivos vêm da instalação, inclusive após atualização. LocalStorage mantém configurações/recordes no sandbox do aplicativo (não sincroniza com navegador e não garante recuperação após desinstalação). O sistema mantém barras e recortes fora dos controles utilizando insets a partir da API 30. Android mínimo 8.0 (API 26), mas uma WebView atualizada com WebGL2 é necessária para o jogo 3D.

### Política de backup e transferência

Os recordes e as configurações são dados locais do jogo. Além de `allowBackup=false`, o manifesto associa regras que excluem todos os domínios de armazenamento suportados do backup legado (Android 8–11) e do backup em nuvem e transferência entre aparelhos (Android 12+). Alguns fabricantes tratam a transferência entre aparelhos independentemente de `allowBackup`, por isso a exclusão explícita é necessária. As regras expressam intenção de prevenção de cópia automática pelo sistema, não uma garantia absoluta para todos os fabricantes, serviços ou métodos de extração. Desinstalar o jogo ou trocar de aparelho pode perder o progresso; não há restauração pelo jogo. A conformidade do manifesto é testada por `node --test android-assets.test.mjs`; o comportamento efetivo requer testes em aparelhos reais com os mecanismos de backup disponíveis.

## Compilar

Requisitos: JDK 17 ou superior compatível, Node.js 24, Android SDK Platform 36 e Build Tools 35.0.0, Gradle 8.13. O plugin Android Gradle é fixado em 8.13.2 e AndroidX WebKit em 1.14.0 e AndroidX Activity em 1.11.0. O CI baixa Gradle com SHA-256 conhecido e instala as ferramentas oficiais de linha de comando Android (arquivo Linux 15859902, SHA-256 publicado em [Android Studio Downloads](https://developer.android.com/studio)) quando o runner não tem sdkmanager. O SDK é restrito ao ambiente descartável do CI. Configure o SDK por `ANDROID_HOME` ou um `android/local.properties` local (não versionado).

```sh
node --test
gradle -p android --no-daemon :app:assembleDebug :app:lintDebug
```

APK: `android/app/build/outputs/apk/debug/app-debug.apk`. A assinatura padrão de depuração é exclusiva para teste. O CI compara byte a byte a lista completa de assets do APK com o staging,
recusando entradas duplicadas, ausentes, divergentes e arquivos extras. As
únicas exceções são os dois caminhos exatos de perfis de otimização de build
Android (`assets/dexopt/baseline.prof` e `baseline.profm`, quando presentes).
O manifesto final mesclado também é verificado com AAPT2: nenhuma permissão
de acesso a recursos do sistema é aceita; somente a permissão privada de
receiver com nome exato do pacote pode vir do AndroidX Core. O CI verifica
a assinatura **debug** já gerada pelo build com apksigner e registra SHA-256
do APK, sem prometer builds idênticos entre máquinas ou chaves de depuração.
A checagem pode ser reproduzida localmente:

```sh
python3 -m unittest discover -s tests -p test_verify_android.py
"$ANDROID_HOME/build-tools/35.0.0/aapt2" dump permissions android/app/build/outputs/apk/debug/app-debug.apk > /tmp/bcl-permissions.txt
python3 tools/verify_android.py android/app/build/outputs/apk/debug/app-debug.apk android/app/build/generated/gameAssets --permission-report /tmp/bcl-permissions.txt
```

[AAPT2](https://developer.android.com/tools/aapt2) inspeciona o manifesto binário
e [AndroidX Core](https://android.googlesource.com/platform/frameworks/support/+/refs/heads/androidx-main/core/core/src/main/AndroidManifest.xml)
define a permissão interna de receiver. A verificação não substitui teste em
hardware, nem auditoria integral de bibliotecas e direitos de imagens/dados. Não há upload de artefato público ou release automático.

## Verificar em Android real (pendente)

Em telefone de teste, instalar o APK debug localmente e ativar modo avião. Verificar abertura inicial do atlas, seleção de estados RN e AM, início e fim de etapa, controles de toque e pausa, mudança de orientação, retorno de segundo plano, modo tático e persistência após fechar/reabrir. Verificar o gesto de voltar: deve percorrer o histórico entre atlas e modo tático e retornar ao sistema quando não houver histórico. Verificar links externos bloqueados e posicionamento das barras em API 35/36; medir FPS e memória em hardware real. Testar atualização do APK mantendo dados de usuário. Nenhuma alegação de aprovação da loja, instalação em aparelho físico, AAB assinado para distribuição ou performance nativa decorre do build.

## Referências oficiais

- [Backup automático Android](https://developer.android.com/identity/data/autobackup)
- [Mudanças de backup e restauração no Android 12](https://developer.android.com/about/versions/12/behavior-changes-12)
- [WebViewAssetLoader](https://developer.android.com/reference/androidx/webkit/WebViewAssetLoader)
- [Riscos de acesso a arquivos em WebView](https://developer.android.com/privacy-and-security/risks/webview-unsafe-file-inclusion)
- [Android Gradle Plugin](https://developer.android.com/build/releases/about-agp)
- [Navegação de retorno AndroidX](https://developer.android.com/guide/navigation/navigation-custom-back)
- [AndroidX WebKit](https://developer.android.com/jetpack/androidx/releases/webkit)
- [Política de API alvo Google Play](https://support.google.com/googleplay/android-developer/answer/16561298)

O target 36 é uma escolha técnica da versão de teste, não certificação da política vigente. Antes da submissão, rever requisitos atuais, declaração de privacidade, licenças de material visual, testes físicos, pacote e assinatura de distribuição, sem publicação automática.
