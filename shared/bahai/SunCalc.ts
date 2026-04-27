/**
 * Sunrise/sunset calculator using NOAA solar position equations.
 * Pure math, no dependencies.
 *
 * Reference: https://gml.noaa.gov/grad/solcalc/solareqns.PDF
 */

/** Convert degrees to radians */
function rad(deg: number): number {
  return (deg * Math.PI) / 180;
}

/** Convert radians to degrees */
function deg(r: number): number {
  return (r * 180) / Math.PI;
}

/**
 * Calculate the Julian Day Number for a given date.
 */
function julianDay(year: number, month: number, day: number): number {
  if (month <= 2) {
    year -= 1;
    month += 12;
  }
  const A = Math.floor(year / 100);
  const B = 2 - A + Math.floor(A / 4);
  return (
    Math.floor(365.25 * (year + 4716)) +
    Math.floor(30.6001 * (month + 1)) +
    day +
    B -
    1524.5
  );
}

/**
 * Calculate the Julian Century from Julian Day.
 */
function julianCentury(jd: number): number {
  return (jd - 2451545.0) / 36525.0;
}

/**
 * Geometric mean longitude of the sun (degrees).
 */
function geomMeanLongSun(T: number): number {
  let L0 = 280.46646 + T * (36000.76983 + 0.0003032 * T);
  L0 = ((L0 % 360) + 360) % 360;
  return L0;
}

/**
 * Geometric mean anomaly of the sun (degrees).
 */
function geomMeanAnomalySun(T: number): number {
  return 357.52911 + T * (35999.05029 - 0.0001537 * T);
}

/**
 * Eccentricity of Earth's orbit.
 */
function eccentricityEarthOrbit(T: number): number {
  return 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
}

/**
 * Sun's equation of center (degrees).
 */
function sunEqOfCenter(T: number): number {
  const M = geomMeanAnomalySun(T);
  const mrad = rad(M);
  return (
    Math.sin(mrad) * (1.914602 - T * (0.004817 + 0.000014 * T)) +
    Math.sin(2 * mrad) * (0.019993 - 0.000101 * T) +
    Math.sin(3 * mrad) * 0.000289
  );
}

/**
 * Sun's true longitude (degrees).
 */
function sunTrueLong(T: number): number {
  return geomMeanLongSun(T) + sunEqOfCenter(T);
}

/**
 * Sun's apparent longitude (degrees).
 */
function sunApparentLong(T: number): number {
  const omega = 125.04 - 1934.136 * T;
  return sunTrueLong(T) - 0.00569 - 0.00478 * Math.sin(rad(omega));
}

/**
 * Mean obliquity of the ecliptic (degrees).
 */
function meanObliquityOfEcliptic(T: number): number {
  const seconds = 21.448 - T * (46.815 + T * (0.00059 - T * 0.001813));
  return 23.0 + (26.0 + seconds / 60.0) / 60.0;
}

/**
 * Corrected obliquity of the ecliptic (degrees).
 */
function obliquityCorrection(T: number): number {
  const omega = 125.04 - 1934.136 * T;
  return meanObliquityOfEcliptic(T) + 0.00256 * Math.cos(rad(omega));
}

/**
 * Solar declination angle (degrees).
 */
function sunDeclination(T: number): number {
  const e = obliquityCorrection(T);
  const lambda = sunApparentLong(T);
  return deg(Math.asin(Math.sin(rad(e)) * Math.sin(rad(lambda))));
}

/**
 * Equation of time (minutes).
 */
function equationOfTime(T: number): number {
  const e = eccentricityEarthOrbit(T);
  const L0 = geomMeanLongSun(T);
  const M = geomMeanAnomalySun(T);
  const epsilon = obliquityCorrection(T);

  let y = Math.tan(rad(epsilon) / 2);
  y *= y;

  const sin2L0 = Math.sin(2 * rad(L0));
  const sinM = Math.sin(rad(M));
  const cos2L0 = Math.cos(2 * rad(L0));
  const sin4L0 = Math.sin(4 * rad(L0));
  const sin2M = Math.sin(2 * rad(M));

  const Etime =
    y * sin2L0 -
    2 * e * sinM +
    4 * e * y * sinM * cos2L0 -
    0.5 * y * y * sin4L0 -
    1.25 * e * e * sin2M;

  return deg(Etime) * 4; // Convert to minutes
}

/**
 * Hour angle for sunrise/sunset (degrees).
 * Returns NaN if the sun never rises or sets at this latitude on this date.
 */
function hourAngleSunrise(lat: number, decl: number): number {
  const latRad = rad(lat);
  const declRad = rad(decl);
  // Standard refraction correction: -0.833 degrees
  const cosHA =
    (Math.cos(rad(90.833)) - Math.sin(latRad) * Math.sin(declRad)) /
    (Math.cos(latRad) * Math.cos(declRad));
  if (cosHA > 1 || cosHA < -1) {
    return NaN; // No sunrise/sunset (polar day or polar night)
  }
  return deg(Math.acos(cosHA));
}

export interface SunTimes {
  sunrise: Date;
  sunset: Date;
}

/**
 * Calculate sunrise and sunset times for a given date and location.
 *
 * @param date - The date (only year/month/day are used, timezone is ignored)
 * @param lat - Latitude in decimal degrees (positive = north)
 * @param lng - Longitude in decimal degrees (positive = east)
 * @returns Sunrise and sunset as Date objects in UTC
 */
export function getSunTimes(date: Date, lat: number, lng: number): SunTimes {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;
  const day = date.getUTCDate();

  const jd = julianDay(year, month, day);
  const T = julianCentury(jd);

  const eqTime = equationOfTime(T);
  const decl = sunDeclination(T);
  const ha = hourAngleSunrise(lat, decl);

  if (isNaN(ha)) {
    // Polar region: sun never rises or sets on this date.
    // Return noon as both sunrise and sunset as a safe fallback.
    const noonMinutes = 720 - 4 * lng - eqTime;
    const noonMs = noonMinutes * 60 * 1000;
    const dayStart = Date.UTC(year, month - 1, day);
    const noon = new Date(dayStart + noonMs);
    return { sunrise: noon, sunset: noon };
  }

  // Sunrise and sunset in minutes from midnight UTC
  const sunriseMinutes = 720 - 4 * (lng + ha) - eqTime;
  const sunsetMinutes = 720 - 4 * (lng - ha) - eqTime;

  const dayStart = Date.UTC(year, month - 1, day);
  const sunrise = new Date(dayStart + sunriseMinutes * 60 * 1000);
  const sunset = new Date(dayStart + sunsetMinutes * 60 * 1000);

  return { sunrise, sunset };
}
