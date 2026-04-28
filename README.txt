KOMPAS — hotový projekt pro iPhone / Android
============================================

Co je uvnitř:
- src/App.jsx — hlavní Ionic React aplikace
- src/main.jsx — spuštění Reactu a Ionic inicializace
- src/styles.css — vzhled aplikace
- public/assets — zdrojové obrázky pro Vite
- www/index.html — hotový build pro Capacitor
- www/assets/compass2.png — statický kruh / podklad kompasu
- www/assets/compass3.png — otáčející se růžice kompasu
- www/assets/arrow.png — červená šipka nahoře
- www/assets/AppIcon-512@2x.png — ikona aplikace
- package.json
- capacitor.config.json

Jak to funguje:
1. Červený trojúhelník nahoře je vždy pevně na místě.
2. Žlutá růžice kompasu se v reálném čase otáčí.
3. Otáčení je vyhlazené, takže nedochází k prudkému skoku při přechodu 359° -> 0°.
4. Zobrazují se:
   - souřadnice v DMS
   - nadmořská výška
   - směr ve stupních
   - světová strana v 16 směrech

Důležité:
- Při běžném otevření lokálního souboru na iPhonu nemusí být dostupný plný přístup k čidlům.
- Nejvhodnější varianta pro odevzdání je spustit aplikaci jako nativní aplikaci přes Capacitor.
- Pro Cvičení 10/11 je aplikace převedená na Ionic React a používá komponenty IonApp, IonPage, IonContent, IonImg, IonItem a IonButton.

---------------------------------
VÝVOJ A BUILD
---------------------------------
1. Instalace balíčků:

   npm install

2. Spuštění v prohlížeči:

   npm run dev

3. Vytvoření webového buildu do složky www:

   npm run build

4. Build + zkopírování webových assetů do Capacitor projektu:

   npm run copy

---------------------------------
SESTAVENÍ PRO iPHONE (macOS)
---------------------------------
1. Otevři terminál ve složce projektu.
2. Spusť:

   npm install
   npx cap add ios
   npx cap add android
   npm run copy

3. Pro kompas se v Capacitoru používá Cordova plugin uvedený v package.json.
4. Otevři iOS projekt:

   npx cap open ios

5. V Xcode přidej oprávnění do ios/App/App/Info.plist:

   <key>NSLocationWhenInUseUsageDescription</key>
   <string>This app needs access to location and compass.</string>

6. Vyber svůj iPhone, nastav Team = Personal Team a spusť aplikaci.

---------------------------------
SESTAVENÍ PRO ANDROID
---------------------------------
1. Po npm install spusť:

   npx cap add android
   npm run copy
   npx cap open android

2. AndroidManifest.xml už obsahuje oprávnění ACCESS_COARSE_LOCATION a ACCESS_FINE_LOCATION.

---------------------------------
SPUŠTĚNÍ NA iPHONU BEZ XCODE
---------------------------------
Je možné zkusit aplikaci otevřít přes HTTPS hosting:
- nahrát složku www na Netlify / Vercel / GitHub Pages
- otevřít stránku v Safari
- stisknout tlačítko pro spuštění

Ale:
- přístup k čidlům v prohlížeči závisí na iOS / Safari
- pro spolehlivou ukázku je lepší použít aplikaci přes Capacitor

---------------------------------
CO UŽ JE HOTOVÉ PRO ZADÁNÍ
---------------------------------
- vzhled je co nejbližší ukázkovému videu
- používají se dodané obrázky
- šipka nahoře je pevná
- kompas se otáčí plynule
- je zde tlačítko pro spuštění čidel vhodné pro iPhone
- je připravená struktura pro sestavení jako nativní aplikace
