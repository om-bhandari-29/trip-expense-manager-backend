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
  const membersInput = body.members;
  let members = [];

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

  if (!Array.isArray(membersInput)) {
    errors.push('members must be an array of names');
  } else {
    members = membersInput.map((member) => (typeof member === 'string' ? member.trim() : member));

    if (members.some((member) => typeof member !== 'string' || member === '')) {
      errors.push('member names must be non-empty strings');
    }
  }

  return {
    errors,
    trip: {
      id,
      name: typeof name === 'string' ? name.trim() : name,
      startDate,
      endDate,
      members,
    },
  };
}

async function findTrip(connection, id) {
  const [rows] = await connection.query('SELECT id FROM trips WHERE id = ?', [id]);
  return rows.length > 0;
}

async function insertTrip(connection, trip) {
  const [result] = await connection.query(
    'INSERT INTO trips (name, start_date, end_date) VALUES (?, ?, ?)',
    [trip.name, trip.startDate, trip.endDate],
  );

  return result.insertId;
}

async function insertTripWithId(connection, trip) {
  await connection.query(
    'INSERT INTO trips (id, name, start_date, end_date) VALUES (?, ?, ?, ?)',
    [trip.id, trip.name, trip.startDate, trip.endDate],
  );

  return trip.id;
}

async function updateTrip(connection, trip) {
  await connection.query(
    'UPDATE trips SET name = ?, start_date = ?, end_date = ? WHERE id = ?',
    [trip.name, trip.startDate, trip.endDate, trip.id],
  );

  return trip.id;
}

async function replaceMembers(connection, tripId, members) {
  await connection.query('DELETE FROM members WHERE tripID = ?', [tripId]);

  if (members.length === 0) {
    return;
  }

  const values = members.map((name) => [tripId, name]);
  await connection.query('INSERT INTO members (tripID, name) VALUES ?', [values]);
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

async function getMembers(tripId) {
  const [rows] = await pool.query(
    'SELECT id, tripID, name FROM members WHERE tripID = ? ORDER BY id',
    [tripId],
  );

  return rows;
}

async function upsertTrip(req, res) {
  const { errors, trip } = validateTrip(req.body || {});

  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();

    const exists = trip.id !== undefined && (await findTrip(connection, trip.id));
    let tripId;

    if (trip.id === undefined) {
      tripId = await insertTrip(connection, trip);
    } else if (exists) {
      tripId = await updateTrip(connection, trip);
    } else {
      tripId = await insertTripWithId(connection, trip);
    }

    await replaceMembers(connection, tripId, trip.members);
    await connection.commit();

    const savedTrip = await getTrip(tripId);
    savedTrip.members = await getMembers(tripId);

    return res.status(exists ? 200 : 201).json(savedTrip);
  } catch (error) {
    try {
      await connection.rollback();
    } catch (rollbackError) {
      console.error('Rollback failed:', rollbackError.message);
    }

    return res.status(500).json({ error: 'Failed to save trip' });
  } finally {
    connection.release();
  }
}

module.exports = { upsertTrip };
