const GEO_TEXT = {
  1: "Вы не разрешили доступ к местоположению",
  2: "Не удалось определить место — проверьте GPS или Wi-Fi",
  3: "Место определялось слишком долго — попробуйте ещё раз",
};

function toPlace(pos) {
  return {
    lat: Number(pos.coords.latitude.toFixed(2)),
    lon: Number(pos.coords.longitude.toFixed(2)),
    accuracy: Math.round(pos.coords.accuracy),
  };
}

export function getPosition() {
  return new Promise((resolve, reject) => {
    if (!("geolocation" in navigator)) {
      reject(new Error("Браузер не умеет определять место"));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => resolve(toPlace(pos)),
      (error) => reject(new Error(GEO_TEXT[error.code] || error.message)),
      { timeout: 10000, maximumAge: 10 * 60 * 1000 },
    );
  });
}

export function distanceKm(a, b) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLon = toRad(b.lon - a.lon);
  const s1 = Math.sin(dLat / 2);
  const s2 = Math.sin(dLon / 2);
  const h = s1 * s1 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * s2 * s2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function nearestCity(pos, cities) {
  let best = null;
  for (const city of cities) {
    const km = distanceKm(pos, city);
    if (best === null || km < best.km) {
      best = { city, km };
    }
  }
  return best;
}

export function watchPlace(onPlace, onError) {
  const id = navigator.geolocation.watchPosition(
    (pos) => onPlace(toPlace(pos)),
    (error) => onError(new Error(GEO_TEXT[error.code] || error.message)),
    { timeout: 10000, maximumAge: 10 * 60 * 1000 },
  );
  return () => navigator.geolocation.clearWatch(id);
}
