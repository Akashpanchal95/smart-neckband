import { Router } from 'express';
import { MedicalReminderService } from '../services/medicalReminderService';

const router = Router();

/**
 * GET /api/reminders/templates
 * Get available reminder templates
 */
router.get('/templates', async (req, res) => {
    try {
        const templates = MedicalReminderService.getTemplates();
        res.json(templates);
    } catch (err: any) {
        console.error('[GET /api/reminders/templates] Error:', err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

/**
 * POST /api/reminders
 * Create a new medical reminder
 */
router.post('/', async (req, res) => {
    const { dogId, userId, reminderType, title, description, scheduledDate, timezone, vetId, templateId } = req.body;

    // Validation: If using template, only need dogId, userId, scheduledDate, and templateId
    // If custom, need reminderType and title as well
    if (!dogId || !userId || !scheduledDate) {
        return res.status(400).json({ error: 'dogId, userId, and scheduledDate are required' });
    }

    if (templateId) {
        // Template-based creation - template provides reminderType and title
        // No additional validation needed, templateId is already checked above
    } else {
        // Custom reminder creation - need reminderType and title
        if (!reminderType || !title) {
            return res.status(400).json({ error: 'reminderType and title are required for custom reminders' });
        }
    }

    try {
        let reminder;

        if (templateId) {
            // Create from template
            reminder = await MedicalReminderService.createFromTemplate(
                dogId,
                userId,
                templateId,
                new Date(scheduledDate),
                timezone || 'UTC',
                vetId
            );
        } else {
            // Create custom reminder
            reminder = await MedicalReminderService.createReminder({
                dog_id: dogId,
                user_id: userId,
                reminder_type: reminderType,
                title,
                description,
                scheduled_date: new Date(scheduledDate),
                timezone: timezone || 'UTC',
                is_completed: false,
                snooze_count: 0,
                vet_id: vetId,
                template_id: templateId
            });
        }

        res.status(201).json(reminder);
    } catch (err: any) {
        console.error('[POST /api/reminders] Error:', err);
        res.status(500).json({ error: err.message || 'Internal Server Error' });
    }
});

/**
 * GET /api/reminders/user/:userId
 * Get upcoming reminders for a user
 */
router.get('/user/:userId', async (req, res) => {
    const { userId } = req.params;
    const days = parseInt(req.query.days as string) || 30;

    try {
        const reminders = await MedicalReminderService.getUpcomingReminders(Number(userId), days);
        res.json(reminders);
    } catch (err: any) {
        console.error(`[GET /api/reminders/user/${userId}] Error:`, err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

/**
 * GET /api/reminders/dog/:dogId
 * Get reminders for a specific dog
 */
router.get('/dog/:dogId', async (req, res) => {
    const { dogId } = req.params;
    const includeCompleted = req.query.includeCompleted === 'true';

    try {
        const reminders = await MedicalReminderService.getDogReminders(Number(dogId), includeCompleted);
        res.json(reminders);
    } catch (err: any) {
        console.error(`[GET /api/reminders/dog/${dogId}] Error:`, err);
        res.status(500).json({ error: 'Internal Server Error' });
    }
});

/**
 * PATCH /api/reminders/:id/complete
 * Mark reminder as completed
 */
router.patch('/:id/complete', async (req, res) => {
    const { id } = req.params;

    try {
        const reminder = await MedicalReminderService.completeReminder(Number(id));
        res.json(reminder);
    } catch (err: any) {
        console.error(`[PATCH /api/reminders/${id}/complete] Error:`, err);
        res.status(500).json({ error: err.message || 'Internal Server Error' });
    }
});

/**
 * PATCH /api/reminders/:id/snooze
 * Snooze reminder
 */
router.patch('/:id/snooze', async (req, res) => {
    const { id } = req.params;
    const hours = parseInt(req.body.hours) || 24;

    try {
        const reminder = await MedicalReminderService.snoozeReminder(Number(id), hours);
        res.json(reminder);
    } catch (err: any) {
        console.error(`[PATCH /api/reminders/${id}/snooze] Error:`, err);
        res.status(500).json({ error: err.message || 'Internal Server Error' });
    }
});

/**
 * PATCH /api/reminders/:id/reschedule
 * Reschedule reminder
 */
router.patch('/:id/reschedule', async (req, res) => {
    const { id } = req.params;
    const { newDate } = req.body;

    if (!newDate) {
        return res.status(400).json({ error: 'newDate is required' });
    }

    try {
        const reminder = await MedicalReminderService.rescheduleReminder(Number(id), new Date(newDate));
        res.json(reminder);
    } catch (err: any) {
        console.error(`[PATCH /api/reminders/${id}/reschedule] Error:`, err);
        res.status(500).json({ error: err.message || 'Internal Server Error' });
    }
});

export default router;
