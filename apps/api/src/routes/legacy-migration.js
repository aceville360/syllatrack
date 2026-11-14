import { Router } from 'express';
import pb from '../utils/pocketbaseClient.js';
import logger from '../utils/logger.js';

const router = Router();

router.post('/migrate-legacy-data', async (req, res) => {
	logger.info('Starting legacy data migration...');

	// Step 1: Find or create Sankara school record
	let schoolRecord;
	const schoolId = 'default-sankara';

	let existingSchools = [];
	try {
		existingSchools = await pb.collection('st_schools').getFullList({
			filter: pb.filter('school_id = {:schoolId}', { schoolId }), 
		});
	} catch (error) {
		logger.error('Error querying existing schools:', error.message);
		throw new Error('Failed to query school records');
	}

	if (existingSchools.length > 0) {
		schoolRecord = existingSchools[0];
		logger.info(`Found existing school record: ${schoolRecord.id}`);
	} else {
		try {
			schoolRecord = await pb.collection('st_schools').create({
				name: 'Sankara',
				school_id: schoolId,
				email: 'default@sankara.school',
			});
			logger.info(`Created new school record: ${schoolRecord.id}`);
		} catch (error) {
			logger.error('Error creating school record:', error.message);
			throw new Error('Failed to create school record');
		}
	}

	const schoolRecordId = schoolRecord.id;

	// Step 2 & 3: Migrate records for each collection
	const collections = ['st_lesson_logs', 'st_homework', 'st_assessments', 'st_timetable'];
	const migratedRecords = {};

	for (const collectionName of collections) {
		logger.info(`Migrating ${collectionName}...`);

		let recordsToMigrate = [];
		try {
			// Query records where school_id is null or empty
			recordsToMigrate = await pb.collection(collectionName).getFullList({
				filter: `school_id = null || school_id = ""`,
			});
		} catch (error) {
			logger.error(`Error querying ${collectionName}:`, error.message);
			migratedRecords[collectionName.replace('st_', '')] = 0;
			continue;
		}

		let migratedCount = 0;

		for (const record of recordsToMigrate) {
			// Validate record has required fields
			if (!record.id) {
				logger.warn(`Skipping record in ${collectionName} with missing id`);
				continue;
			}

			try {
				await pb.collection(collectionName).update(record.id, {
					school_id: schoolRecordId,
				});
				migratedCount++;
			} catch (error) {
				logger.error(`Error updating record ${record.id} in ${collectionName}:`, error.message);
				// Continue with next record instead of failing entire migration
				continue;
			}
		}

		migratedRecords[collectionName.replace('st_', '')] = migratedCount;
		logger.info(`Migrated ${migratedCount} records in ${collectionName}`);
	}

	logger.info('Legacy data migration completed successfully');

	res.status(200).json({
		success: true,
		message: 'Legacy data migration completed successfully',
		data: {
			migratedRecords: {
				lesson_logs: migratedRecords.lesson_logs,
				homework: migratedRecords.homework,
				assessments: migratedRecords.assessments,
				timetable: migratedRecords.timetable,
			},
			schoolId: schoolId,
		},
	});
});

export default router;