const { pool } = require('../config/database');

function isIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function validateTrip(body) {
  const errors = [];
  const id = body.id;
  const name = body.name;
  const startDate = body.startDate;
  const endDate = body.endDate;

  if (id !== undefined && (!Number.isInteger(id) || id <= 0)) {
    errors.push('id must be a positive integer');
  }

  if (typeof name !== 'string' || name.trim() === '') {
    errors.push('name is required');
  }

  if (!isIsoDate(startDate)) {
    errors.push('startDate must be a valid YYYY-MM-DD date');
  }

  if (!isIsoDate(endDate)) {
    errors.push('endDate must be a valid YYYY-MM-DD date');
  }

  if (isIsoDate(startDate) && isIsoDate(endDate) && startDate > endDate) {
    errors.push('startDate must be before or equal to endDate');
  }

  return {
    errors,
    trip: {
      id,
      name: typeof name === 'string' ? name.trim() : name,
      startDate,
      endDate,
    },
  };
}

async function findTrip(id) {
  const [rows] = await pool.query('SELECT id FROM trips WHERE id = ?', [id]);
  return rows.length > 0;
}

async function saveTrip(trip) {
  await pool.query(
    `INSERT INTO trips (id, name, start_date, end_date)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       name = VALUES(name),
       start_date = VALUES(start_date),
       end_date = VALUES(end_date)`,
    [trip.id ?? null, trip.name, trip.startDate, trip.endDate],
  );
}

async function getTrip(id) {
  const [rows] = await pool.query(
    `SELECT id, name, DATE_FORMAT(start_date, '%Y-%m-%d') AS startDate,
            DATE_FORMAT(end_date, '%Y-%m-%d') AS endDate
     FROM trips WHERE id = ?`,
    [id],
  );

  return rows[0];
}

async function upsertTrip(req, res) {
  const { errors, trip } = validateTrip(req.body || {});

  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  try {
    const exists = trip.id !== undefined && (await findTrip(trip.id));

    if (trip.id === undefined) {
      const [result] = await pool.query(
        'INSERT INTO trips (name, start_date, end_date) VALUES (?, ?, ?)',
        [trip.name, trip.startDate, trip.endDate],
      );
      trip.id = result.insertId;
    } else {
      await saveTrip(trip);
    }

    const savedTrip = await getTrip(trip.id);
    return res.status(exists ? 200 : 201).json(savedTrip);
  } catch (error) {
    return res.status(500).json({ error: 'Failed to save trip' });
  }
}

module.exports = { upsertTrip };
