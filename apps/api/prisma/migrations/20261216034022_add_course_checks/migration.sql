-- This is an empty migration.
ALTER TABLE "Course" ADD CONSTRAINT "Course_credits_check" CHECK ("credits" BETWEEN 1 AND 10);

ALTER TABLE "CoursePrerequisite" ADD CONSTRAINT "CoursePrerequisite_not_self_check" CHECK ("courseId" <> "prerequisiteId");