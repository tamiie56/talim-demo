import { act } from "./db.js";

// Student actions on their own courses (the rules live in server/api.js). Each answers { ok } or { error }.
export const enrollNow = (courseId) => act("/enroll", { courseId }); // join a course without a parent
export const leaveCourse = (courseId) => act("/purchases/leave", { courseId }); // cancel a course the student bought themselves
export const askParentToCancel = (courseId) => act("/cancel-requests", { courseId }); // the parent who bought it decides
export const withdrawCancelRequest = (courseId) => act("/cancel-requests/withdraw", { courseId });
