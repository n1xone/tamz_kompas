import { useCallback, useEffect, useRef, useState } from 'react';
import {
  IonApp,
  IonButton,
  IonContent,
  IonHeader,
  IonImg,
  IonItem,
  IonLabel,
  IonNote,
  IonPage,
  IonText,
  IonTitle,
  IonToolbar
} from '@ionic/react';

const directions16 = [
  'S', 'SSV', 'SV', 'VSV',
  'V', 'VJV', 'JV', 'JJV',
  'J', 'JJZ', 'JZ', 'ZJZ',
  'Z', 'ZSZ', 'SZ', 'SSZ'
];

const initialInfo = {
  coords: '-',
  altitude: '-',
  degrees: '0.0 deg',
  direction: 'S'
};

function normalize360(value) {
  return ((value % 360) + 360) % 360;
}

function shortestDelta(from, to) {
  return ((to - from + 540) % 360) - 180;
}

function degreesToDirection16(degrees) {
  const index = Math.round(normalize360(degrees) / 22.5) % 16;
  return directions16[index];
}

function toDMS(value, positive, negative) {
  const abs = Math.abs(value);
  const deg = Math.floor(abs);
  const minutesFloat = (abs - deg) * 60;
  const min = Math.floor(minutesFloat);
  const sec = ((minutesFloat - min) * 60).toFixed(2);
  return `${deg}° ${min}' ${sec}" ${value >= 0 ? positive : negative}`;
}

function formatCoords(lat, lon) {
  return `${toDMS(lat, 'N', 'S')}, ${toDMS(lon, 'E', 'W')}`;
}

function formatError(error) {
  if (typeof error === 'string') return error;
  if (error?.message) return error.message;
  return JSON.stringify(error);
}

export default function App() {
  const [info, setInfo] = useState(initialInfo);
  const [status, setStatus] = useState('Stiskni "Spustit kompas". Na iPhonu se může zobrazit žádost o přístup k orientaci zařízení a poloze.');
  const [isStarted, setIsStarted] = useState(false);
  const [displayedAngle, setDisplayedAngle] = useState(0);

  const displayedAngleRef = useRef(0);
  const targetAngleRef = useRef(0);
  const headingOffsetRef = useRef(0);
  const rafRef = useRef(null);
  const geoWatchRef = useRef(null);
  const compassWatchRef = useRef(null);
  const browserOrientationStartedRef = useRef(false);

  const renderHeading = useCallback((angle) => {
    const normalized = normalize360(angle);
    const direction = degreesToDirection16(normalized);
    setDisplayedAngle(normalized);
    setInfo((current) => ({
      ...current,
      degrees: `${normalized.toFixed(1)}°`,
      direction
    }));
  }, []);

  const animateCompass = useCallback(() => {
    const current = displayedAngleRef.current;
    const target = targetAngleRef.current;
    const delta = shortestDelta(current, target);
    const next = normalize360(current + delta * 0.14);

    displayedAngleRef.current = next;
    renderHeading(next);
    rafRef.current = requestAnimationFrame(animateCompass);
  }, [renderHeading]);

  const ensureAnimation = useCallback(() => {
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(animateCompass);
    }
  }, [animateCompass]);

  const updateHeading = useCallback((rawHeading) => {
    if (!Number.isFinite(rawHeading)) return;
    targetAngleRef.current = normalize360(rawHeading + headingOffsetRef.current);
    ensureAnimation();
    setStatus('Kompas běží. Otáčení je vyhlazené a bez skoku mezi 359° a 0°.');
  }, [ensureAnimation]);

  const startGeolocation = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setInfo((current) => ({
        ...current,
        coords: 'Geolokace není podporována',
        altitude: 'Není dostupná'
      }));
      return;
    }

    if (geoWatchRef.current !== null) return;

    geoWatchRef.current = navigator.geolocation.watchPosition(
      (position) => {
        const { latitude, longitude, altitude } = position.coords;
        setInfo((current) => ({
          ...current,
          coords: formatCoords(latitude, longitude),
          altitude: altitude == null ? 'Není dostupná' : `${altitude.toFixed(1)} m n. m.`
        }));
      },
      (error) => {
        setInfo((current) => ({
          ...current,
          coords: 'Poloha není dostupná',
          altitude: 'Není dostupná'
        }));
        setStatus(`Nepodařilo se získat geolokaci: ${error.message}`);
      },
      {
        enableHighAccuracy: true,
        maximumAge: 1000,
        timeout: 15000
      }
    );
  }, []);

  const startCordovaCompass = useCallback(() => {
    if (!navigator.compass || typeof navigator.compass.watchHeading !== 'function') {
      return false;
    }

    if (compassWatchRef.current !== null) return true;

    compassWatchRef.current = navigator.compass.watchHeading(
      (heading) => {
        const value = Number.isFinite(heading.trueHeading) && heading.trueHeading >= 0
          ? heading.trueHeading
          : heading.magneticHeading;
        updateHeading(value);
      },
      (error) => {
        setStatus(`Chyba Cordova Compass: ${formatError(error)}`);
      },
      {
        frequency: 80
      }
    );

    return true;
  }, [updateHeading]);

  const browserOrientationHandler = useCallback((event) => {
    let heading = null;

    if (typeof event.webkitCompassHeading === 'number') {
      heading = event.webkitCompassHeading;
    } else if (typeof event.alpha === 'number') {
      heading = 360 - event.alpha;
    }

    if (heading !== null) updateHeading(heading);
  }, [updateHeading]);

  const startBrowserOrientation = useCallback(() => {
    if (browserOrientationStartedRef.current) return true;
    window.addEventListener('deviceorientation', browserOrientationHandler, true);
    browserOrientationStartedRef.current = true;
    return true;
  }, [browserOrientationHandler]);

  const requestOrientationPermissionIfNeeded = async () => {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      const result = await DeviceOrientationEvent.requestPermission();
      return result === 'granted';
    }
    return true;
  };

  const startAll = useCallback(async () => {
    try {
      const granted = await requestOrientationPermissionIfNeeded();
      if (!granted) {
        setStatus('Přístup k orientaci zařízení nebyl povolen. Povol přístup k pohybu a orientaci a zkus to znovu.');
        return;
      }

      startGeolocation();
      const nativeStarted = startCordovaCompass();
      if (!nativeStarted) startBrowserOrientation();

      setIsStarted(true);
      setStatus(
        nativeStarted
          ? 'Byl spuštěn nativní kompas pomocí Cordova pluginu.'
          : 'Kompas běží pomocí DeviceOrientation API. V Safari jej otevírej přes HTTPS nebo uvnitř aplikace Capacitor.'
      );
    } catch (error) {
      setStatus(`Kompas se nepodařilo spustit: ${formatError(error)}`);
    }
  }, [startBrowserOrientation, startCordovaCompass, startGeolocation]);

  const recenterHeading = () => {
    headingOffsetRef.current = normalize360(-targetAngleRef.current);
    setStatus('Aktuální směr byl nastaven jako 0°.');
  };

  useEffect(() => {
    ensureAnimation();

    if (window.Capacitor || window.cordova) {
      setStatus('Aplikace běží v nativním obalu. Stiskni "Spustit kompas".');
    }

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (geoWatchRef.current !== null) navigator.geolocation.clearWatch(geoWatchRef.current);
      if (compassWatchRef.current !== null && navigator.compass?.clearWatch) {
        navigator.compass.clearWatch(compassWatchRef.current);
      }
      window.removeEventListener('deviceorientation', browserOrientationHandler, true);
    };
  }, [browserOrientationHandler, ensureAnimation]);

  return (
    <IonApp>
      <IonPage>
        <IonHeader translucent>
          <IonToolbar>
            <IonTitle>Kompas</IonTitle>
          </IonToolbar>
        </IonHeader>

        <IonContent fullscreen className="compass-content">
          <div className="app-shell">
            <section className="compass-panel">
              <IonImg className="compass-layer" src="assets/compass2.png" alt="Podklad kompasu" />
              <IonImg
                className="rose-layer"
                src="assets/compass3.png"
                alt="Růžice kompasu"
                style={{ transform: `rotate(${-displayedAngle}deg)` }}
              />
              <div className="arrow-wrap">
                <IonImg className="arrow" src="assets/arrow.png" alt="Šipka severu" />
              </div>
              <div className="center-dot" />
              <div className="heading-overlay">
                <strong>{info.degrees}</strong>
                <span>{info.direction}</span>
              </div>
            </section>

            <div className="controls">
              <IonButton expand="block" onClick={startAll}>
                {isStarted ? 'Kompas spuštěn' : 'Spustit kompas'}
              </IonButton>
              <IonButton expand="block" fill="outline" color="light" onClick={recenterHeading}>
                Nastavit aktuální směr jako 0°
              </IonButton>
            </div>

            <section className="info-panel">
              <IonItem>
                <IonLabel>Souřadnice (DMS)</IonLabel>
                <IonNote slot="end">{info.coords}</IonNote>
              </IonItem>
              <IonItem>
                <IonLabel>Nadmořská výška</IonLabel>
                <IonNote slot="end">{info.altitude}</IonNote>
              </IonItem>
              <IonItem>
                <IonLabel>Směr natočení telefonu</IonLabel>
                <IonNote slot="end">{info.degrees}</IonNote>
              </IonItem>
              <IonItem lines="none">
                <IonLabel>Světová strana (16 směrů)</IonLabel>
                <IonNote slot="end">{info.direction}</IonNote>
              </IonItem>
            </section>

            <IonText className="status-panel">
              <p>{status}</p>
            </IonText>
          </div>
        </IonContent>
      </IonPage>
    </IonApp>
  );
}
