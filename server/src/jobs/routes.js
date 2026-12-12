// GET /api/staff/jobs, PATCH /api/staff/jobs/:id (docs/api/05-staff.md). Owner: Phúc.
// Mounted at /api/staff behind requireAuth → add requireRole('staff') per route.
import { Router } from 'express'
import { z } from 'zod'
import { requireRole } from '../auth/middleware.js'
import { checkIds } from '../http/ids.js'
import { validate } from '../http/validate.js'
import { listStaffJobs, updateStaffJob } from './service.js'

export const router = Router()

const updateJobBody = z.strictObject({
  status: z.enum(['Chưa bắt đầu', 'Đang làm', 'Hoàn thành'], {
    error: 'Trạng thái công việc phải là Chưa bắt đầu, Đang làm hoặc Hoàn thành.',
  }),
})

router.get('/jobs', requireRole('staff'), async (req, res) => {
  const items = await listStaffJobs(req.user)
  res.json({ items })
})

router.patch(
  '/jobs/:id',
  requireRole('staff'),
  checkIds('id'),
  validate({ body: updateJobBody }),
  async (req, res) => {
    const updated = await updateStaffJob(req.params.id, req.user, req.valid.body.status)
    res.json(updated)
  },
)
