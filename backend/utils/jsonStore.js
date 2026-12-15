const fs = require("fs");
const path = require("path");

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(__dirname, "..", "data");
const writeQueues = new Map();

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getFilePath(collection) {
  ensureDataDir();
  return path.join(DATA_DIR, `${collection}.json`);
}

function readCollection(collection) {
  const filePath = getFilePath(collection);
  if (!fs.existsSync(filePath)) {
    return [];
  }
  try {
    const raw = fs.readFileSync(filePath, "utf8").trim();
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error(`Failed to read collection "${collection}":`, err.message);
    return [];
  }
}

function prependRecord(collection, record) {
  const previous = writeQueues.get(collection) || Promise.resolve();
  const next = previous.then(async () => {
    const filePath = getFilePath(collection);
    const tmpPath = `${filePath}.tmp`;
    const records = readCollection(collection);
    records.unshift(record);
    await fs.promises.writeFile(tmpPath, JSON.stringify(records, null, 2), "utf8");
    await fs.promises.rename(tmpPath, filePath);
    return record;
  });

  writeQueues.set(
    collection,
    next.catch(() => {})
  );
  return next;
}

module.exports = {
  DATA_DIR,
  readCollection,
  prependRecord,
};
