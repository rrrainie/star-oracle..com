/* Astro calculations, written by hand (no library, no API).
   Positions are ecliptic longitudes in degrees, 0 = start of Aries.
   Accuracy: Sun about 0.01 degrees, Moon about 0.3 degrees, enough to tell the sign.
   For entertainment only. */

const SIGNS = [
  { name: "Aries",       glyph: "♈", element: "Fire",  words: "bold, direct, restless" },
  { name: "Taurus",      glyph: "♉", element: "Earth", words: "steady, sensual, loyal" },
  { name: "Gemini",      glyph: "♊", element: "Air",   words: "curious, quick, playful" },
  { name: "Cancer",      glyph: "♋", element: "Water", words: "tender, protective, intuitive" },
  { name: "Leo",         glyph: "♌", element: "Fire",  words: "radiant, proud, generous" },
  { name: "Virgo",       glyph: "♍", element: "Earth", words: "careful, honest, helpful" },
  { name: "Libra",       glyph: "♎", element: "Air",   words: "graceful, fair, seeking balance" },
  { name: "Scorpio",     glyph: "♏", element: "Water", words: "intense, private, transforming" },
  { name: "Sagittarius", glyph: "♐", element: "Fire",  words: "free, hopeful, far-seeing" },
  { name: "Capricorn",   glyph: "♑", element: "Earth", words: "patient, ambitious, grounded" },
  { name: "Aquarius",    glyph: "♒", element: "Air",   words: "original, detached, visionary" },
  { name: "Pisces",      glyph: "♓", element: "Water", words: "dreamy, compassionate, porous" }
];

const Astro = (function () {
  const RAD = Math.PI / 180;
  const norm = (d) => ((d % 360) + 360) % 360;
  const sin = (d) => Math.sin(d * RAD);
  const cos = (d) => Math.cos(d * RAD);

  // Julian Day from a UTC millisecond timestamp
  // 中文/EN: Julian Day = continuous day count, the base of all astronomy maths. 儒略日:天文计算的时间基准
  function julianDay(utcMs) { return utcMs / 86400000 + 2440587.5; }

  // EN: Sun's position on the zodiac (Meeus). 中文:太阳在黄道上的位置 = 太阳星座
  function sunLongitude(jd) {
    const T = (jd - 2451545) / 36525;
    const L0 = 280.46646 + 36000.76983 * T;
    const M = 357.52911 + 35999.05029 * T;
    const C = (1.914602 - 0.004817 * T) * sin(M) + 0.019993 * sin(2 * M) + 0.000289 * sin(3 * M);
    const omega = 125.04 - 1934.136 * T;
    return norm(L0 + C - 0.00569 - 0.00478 * sin(omega));
  }

  // EN: Moon's position, 12 main correction terms. 中文:月亮位置 = 月亮星座(12个主要修正项,误差约0.3°)
  function moonLongitude(jd) {
    const T = (jd - 2451545) / 36525;
    const L = 218.3164477 + 481267.88123421 * T;   // mean longitude
    const D = 297.8501921 + 445267.1114034 * T;    // mean elongation
    const M = 357.5291092 + 35999.0502909 * T;     // sun's mean anomaly
    const Mp = 134.9633964 + 477198.8675055 * T;   // moon's mean anomaly
    const F = 93.2720950 + 483202.0175233 * T;     // argument of latitude
    const lon = L
      + 6.288774 * sin(Mp) + 1.274027 * sin(2 * D - Mp) + 0.658314 * sin(2 * D)
      + 0.213618 * sin(2 * Mp) - 0.185116 * sin(M) - 0.114332 * sin(2 * F)
      + 0.058793 * sin(2 * D - 2 * Mp) + 0.057066 * sin(2 * D - M - Mp)
      + 0.053322 * sin(2 * D + Mp) + 0.045758 * sin(2 * D - M)
      - 0.040923 * sin(M - Mp) - 0.034720 * sin(D) - 0.030383 * sin(M + Mp);
    return norm(lon);
  }

  // Ascendant: the sign rising on the eastern horizon at that moment and place
  // EN: Rising sign = zodiac degree rising on the east horizon; needs time + latitude + longitude. 中文:上升星座 = 东方地平线上升起的度数;需要出生时间和经纬度。下降 = 上升+180°
  function ascendant(jd, latDeg, lonEastDeg) {
    const T = (jd - 2451545) / 36525;
    const gmst = 280.46061837 + 360.98564736629 * (jd - 2451545) + 0.000387933 * T * T;
    const ramc = norm(gmst + lonEastDeg);                       // local sidereal time in degrees
    const eps = 23.439291 - 0.0130042 * T;                      // tilt of the earth's axis
    const y = cos(ramc);
    const x = -(sin(ramc) * cos(eps) + Math.tan(latDeg * RAD) * sin(eps));
    return norm(Math.atan2(y, x) / RAD);
  }

  // Local clock time in a named time zone -> UTC milliseconds (handles daylight saving history)
  // EN: convert local birth time to UTC using the time zone (handles daylight saving history). 中文:用时区把出生当地时间换成UTC(含夏令时)
  function tzOffsetMs(utcMs, tz) {
    const f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit",
      day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const p = {};
    f.formatToParts(new Date(utcMs)).forEach((x) => { p[x.type] = x.value; });
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - utcMs;
  }
  function localToUtcMs(y, mo, d, h, mi, tz) {
    const guess = Date.UTC(y, mo - 1, d, h, mi);
    const first = guess - tzOffsetMs(guess, tz);
    return guess - tzOffsetMs(first, tz);
  }

  const PHASES = ["New Moon", "Waxing Crescent", "First Quarter", "Waxing Gibbous",
                  "Full Moon", "Waning Gibbous", "Last Quarter", "Waning Crescent"];
  // EN: phase from Moon-Sun angle. 中文:用月亮和太阳的夹角得到月相
  function moonPhase(jd) {                                      // how far ahead of the sun the moon is
    const elong = norm(moonLongitude(jd) - sunLongitude(jd));
    return { elong, name: PHASES[Math.floor((elong + 22.5) / 45) % 8], lit: (1 - cos(elong)) / 2 };
  }

  // EN: degrees -> sign name + degree in sign. 中文:黄经度数 -> 星座和度数
  function signOf(lon) {
    const i = Math.floor(norm(lon) / 30);
    return { index: i, sign: SIGNS[i], degree: Math.floor(norm(lon) % 30) };
  }

  // Everything for one person. birth = { y, mo, d, h, mi, timeKnown, place: {lat, lon, tz} | null }
  // EN: main entry: birth data in, Sun/Moon/Rising/Descendant out. 中文:主入口:输入出生信息,输出太阳月亮上升下降
  function chart(birth) {
    const tz = (birth.place && birth.place.tz) || Intl.DateTimeFormat().resolvedOptions().timeZone;
    const h = birth.timeKnown ? birth.h : 12;
    const mi = birth.timeKnown ? birth.mi : 0;
    const jd = julianDay(localToUtcMs(birth.y, birth.mo, birth.d, h, mi, tz));
    const sun = sunLongitude(jd), moon = moonLongitude(jd);
    const result = { jd, sun, moon, phase: moonPhase(jd), asc: null, desc: null, timeKnown: birth.timeKnown, hasPlace: !!birth.place };
    if (birth.timeKnown && birth.place) {
      result.asc = ascendant(jd, birth.place.lat, birth.place.lon);
      result.desc = norm(result.asc + 180);                     // descendant is opposite the ascendant
    }
    return result;
  }

  return { sunLongitude, moonLongitude, ascendant, julianDay, localToUtcMs, moonPhase, signOf, chart, norm };
})();
