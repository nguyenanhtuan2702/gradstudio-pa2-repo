// jobs.repo (TN §2.7, §5.2). Owner: Phúc.
export async function insertJobs(db, jobs) {
  for (const job of jobs) {
    await db.query(
      `INSERT INTO jobs (id, booking_id, staff_id, work, status)
       VALUES ($1, $2, $3, $4, 'Chưa bắt đầu')
       ON CONFLICT (booking_id, work) DO NOTHING`,
      [job.id, job.bookingId, job.staffId, job.work],
    )
  }
}

export async function updateJobStaff(db, bookingId, work, staffId) {
  await db.query(
    `UPDATE jobs
        SET staff_id = $3
      WHERE booking_id = $1 AND work = $2 AND staff_id IS DISTINCT FROM $3`,
    [bookingId, work, staffId],
  )
}

const JOB_CONTEXT_SELECT = `
  SELECT j.id,
         j.booking_id,
         j.staff_id,
         j.work,
         j.status,
         u.name AS staff_name,
         b.day,
         b.makeup_start,
         b.makeup_end,
         b.shoot_start,
         b.shoot_end,
         b.room,
         b.status AS booking_status,
         b.payment_status,
         b.final_file_link
    FROM jobs j
    JOIN bookings b ON b.id = j.booking_id
    JOIN users u ON u.id = j.staff_id`

export async function listByStaffId(db, staffId) {
  const { rows } = await db.query(
    `${JOB_CONTEXT_SELECT}
      WHERE j.staff_id = $1
      ORDER BY b.day ASC,
               CASE j.work WHEN 'Make-up' THEN 1 WHEN 'Chụp ảnh' THEN 2 ELSE 3 END ASC,
               j.id ASC`,
    [staffId],
  )
  return rows
}

export async function getJobWithContext(db, jobId, { forUpdate = false } = {}) {
  const { rows } = await db.query(
    `${JOB_CONTEXT_SELECT}
      WHERE j.id = $1${forUpdate ? ' FOR UPDATE OF j, b' : ''}`,
    [jobId],
  )
  return rows[0] || null
}

export async function updateStatus(db, jobId, status) {
  const { rows } = await db.query(
    `UPDATE jobs
        SET status = $2
      WHERE id = $1
      RETURNING id, status`,
    [jobId, status],
  )
  return rows[0] || null
}
