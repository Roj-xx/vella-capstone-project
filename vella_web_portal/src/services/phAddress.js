import phAddresses from "../assets/data/ph_addresses.json";

const pad = (n, w) => String(n).padStart(w, "0");

const REGION_LABELS = Object.keys(phAddresses);

const regionCodeOf = (regionName) => {
  const idx = REGION_LABELS.indexOf(regionName);
  return idx === -1 ? "" : pad(idx + 1, 2);
};

const regionByName = new Map(
  REGION_LABELS.map((name) => [name, { region_name: name, region_code: regionCodeOf(name) }])
);

// Build province/city/barangay lookups with stable deterministic codes.
const PROVINCE_CACHE = [];
const CITY_CACHE = [];
const BARANGAY_CACHE = [];

REGION_LABELS.forEach((regionLabel) => {
  const region = phAddresses[regionLabel];
  const regionCode = regionCodeOf(regionLabel);

  Object.keys(region).forEach((provinceName, pIndex) => {
    const provinceCode = `${regionCode}${pad(pIndex + 1, 2)}`;
    PROVINCE_CACHE.push({
      province_name: provinceName,
      province_code: provinceCode,
      region_code: regionCode,
    });

    const cities = region[provinceName];
    Object.keys(cities).forEach((cityName, cIndex) => {
      const cityCode = `${provinceCode}${pad(cIndex + 1, 2)}`;
      CITY_CACHE.push({
        city_name: cityName,
        city_code: cityCode,
        province_code: provinceCode,
        region_code: regionCode,
      });

      const rawBarangays = cities[cityName] || [];
      // Defensive: tolerate object-as-index-map or scalar values so a
      // malformed entry can never throw at module load (white screen).
      const barangays = Array.isArray(rawBarangays)
        ? rawBarangays
        : typeof rawBarangays === "object"
          ? Object.keys(rawBarangays)
              .sort((x, y) => Number(x) - Number(y))
              .map((k) => rawBarangays[k])
          : [rawBarangays];
      barangays.forEach((brgyName, bIndex) => {
        BARANGAY_CACHE.push({
          brgy_name: brgyName,
          brgy_code: `${cityCode}${pad(bIndex + 1, 3)}`,
          city_code: cityCode,
          province_code: provinceCode,
          region_code: regionCode,
        });
      });
    });
  });
});

const clone = (obj) => ({ ...obj });

export const regions = async () =>
  REGION_LABELS.map((name) => clone(regionByName.get(name)));

export const regionByCode = async (code) => {
  const region = REGION_LABELS.map((name) => regionByName.get(name))
    .find((r) => r.region_code === code);
  return region ? clone(region) : undefined;
};

export const regionsByCode = async (code) => {
  const list = await regions();
  return list.find((r) => r.region_code === code);
};

export const provinces = async (regionCode) =>
  PROVINCE_CACHE.filter((p) => p.region_code === regionCode).map(clone);

export const provincesByCode = async (code) =>
  provinces(String(code).slice(0, 2));

export const provinceByName = async (name) => {
  const found = PROVINCE_CACHE.find(
    (p) => p.province_name === name || p.province_name.toLowerCase() === String(name || "").toLowerCase()
  );
  return found ? clone(found) : undefined;
};

export const cities = async (provinceCode) =>
  CITY_CACHE.filter((c) => c.province_code === provinceCode).map(clone);

export const barangays = async (cityCode) =>
  BARANGAY_CACHE.filter((b) => b.city_code === cityCode).map(clone);

export default { regions, regionsByCode, provinceByName, provinces, cities, barangays };