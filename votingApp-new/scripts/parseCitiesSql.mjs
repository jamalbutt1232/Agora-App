/**
 * Build `assets/data/provinces.json` + `assets/data/cities.json` from the **canonical** DB seed:
 *
 *   voter_app_backend-master/sql/seed_cities.sql
 *
 * That file defines `INSERT INTO province (provinceName) …` then `INSERT INTO city (provinceID, cityName) …`.
 * Province `provinceID` in JSON is 1-based order of rows in the province INSERT; each city row
 * keeps `provinceID` from SQL; `cityID` is 1-based row order in the city INSERT (matches a fresh DB
 * load when IDs are assigned sequentially).
 *
 * Run from repo: `cd votingApp-rn && npm run geo:sql`
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const sqlPath = path.join(
  root,
  "..",
  "voter_app_backend-master",
  "sql",
  "seed_cities.sql",
);

const sql = fs.readFileSync(sqlPath, "utf8");

function parseProvinceNames(sqlText) {
  const beforeCity = sqlText.split(/insert\s+into\s+city/i)[0];
  const m = beforeCity.match(
    /province\s*\(\s*provinceName\s*\)\s*values\s*([\s\S]*?);/i,
  );
  if (!m) {
    throw new Error("Could not find province INSERT in cities.sql");
  }
  const body = m[1];
  const names = [];
  const re = /\(\s*"((?:\\.|[^"\\])*)"\s*\)/g;
  let x;
  while ((x = re.exec(body)) !== null) {
    names.push(x[1].replace(/\\"/g, '"').replace(/\\'/g, "'"));
  }
  return names;
}

function parseCityRows(sqlText) {
  const m = sqlText.match(
    /city\s*\(\s*provinceID\s*,\s*cityName\s*\)\s*values\s*([\s\S]*)/i,
  );
  if (!m) {
    throw new Error("Could not find city INSERT in cities.sql");
  }
  let body = m[1].trim();
  if (body.endsWith(";")) body = body.slice(0, -1).trim();

  const rows = [];
  const re = /\(\s*(\d+)\s*,\s*"((?:\\.|[^"\\])*)"\s*\)/g;
  let x;
  while ((x = re.exec(body)) !== null) {
    rows.push({
      provinceID: x[1],
      name: x[2].replace(/\\"/g, '"').replace(/\\'/g, "'"),
    });
  }
  return rows;
}

const provinceNames = parseProvinceNames(sql);
const provinces = provinceNames.map((name, i) => ({
  provinceID: String(i + 1),
  name,
}));

const cityRows = parseCityRows(sql);
const cities = cityRows.map((row, i) => ({
  cityID: String(i + 1),
  provinceID: row.provinceID,
  name: row.name,
}));

const outDir = path.join(root, "assets", "data");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, "provinces.json"),
  JSON.stringify(provinces),
  "utf8",
);
fs.writeFileSync(
  path.join(outDir, "cities.json"),
  JSON.stringify(cities),
  "utf8",
);

console.log(
  "From cities.sql →",
  provinces.length,
  "provinces,",
  cities.length,
  "cities",
);
