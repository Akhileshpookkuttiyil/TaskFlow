import type { Request } from 'express';
import type { Types } from 'mongoose';
import { Comment } from '../models/Comment';
import { Project } from '../models/Project';
import { Task, type TaskPriority, type TaskStatus } from '../models/Task';
import { User } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';
import {
  resolveUpcomingDeadlineWindow,
  UPCOMING_DEADLINES_LIMIT,
} from '../utils/upcomingDeadlines';

const ASSIGNED_TASKS_LIMIT = 5;
const RECENT_ACTIVITY_LIMIT = 10;

const currentUserId = (req: Request): Types.ObjectId => {
  if (!req.user) throw new ApiError(401, 'UNAUTHORIZED', 'Not authorized');
  return req.user._id;
};

const visibleTo = (userId: Types.ObjectId) => ({
  $or: [{ owner: userId }, { members: userId }],
});

interface EntitySummary {
  _id: Types.ObjectId;
  name: string;
}

interface TaskSummary {
  _id: Types.ObjectId;
  title: string;
}

interface DashboardCounts {
  projects: number;
  tasks: number;
  pending: number;
  inProgress: number;
  completed: number;
  overdue: number;
  assignedToMe: number;
}

interface DashboardCountsAgg {
  tasks: number;
  pending: number;
  inProgress: number;
  completed: number;
  overdue: number;
  assignedToMe: number;
}

interface AssignedTaskAgg {
  _id: Types.ObjectId;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: Date | null;
  project: Types.ObjectId;
}

interface AssignedTaskItem {
  _id: Types.ObjectId;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: Date | null;
  project: EntitySummary;
}

interface UpcomingDeadlineAgg {
  _id: Types.ObjectId;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: Date;
  project: Types.ObjectId;
}

interface UpcomingDeadlineItem {
  _id: Types.ObjectId;
  title: string;
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: Date;
  project: EntitySummary;
}

interface CommentActivityAgg {
  eventId: Types.ObjectId;
  createdAt: Date;
  actorId: Types.ObjectId;
  content: string;
  task: TaskSummary;
  projectId: Types.ObjectId;
}

interface StatusChangeActivityAgg {
  eventId?: Types.ObjectId;
  createdAt: Date;
  actorId: Types.ObjectId;
  fromStatus: TaskStatus;
  toStatus: TaskStatus;
  task: TaskSummary;
  projectId: Types.ObjectId;
}

type ActivityCandidate =
  | {
      type: 'comment';
      eventId: string;
      createdAt: Date;
      actorId: Types.ObjectId;
      task: TaskSummary;
      projectId: Types.ObjectId;
      content: string;
      tieBreakDetail: string;
    }
  | {
      type: 'status_change';
      eventId: string;
      createdAt: Date;
      actorId: Types.ObjectId;
      task: TaskSummary;
      projectId: Types.ObjectId;
      fromStatus: TaskStatus;
      toStatus: TaskStatus;
      tieBreakDetail: string;
    };

type RecentActivityItem =
  | {
      type: 'comment';
      createdAt: Date;
      actor: EntitySummary;
      task: TaskSummary;
      project: EntitySummary;
      content: string;
    }
  | {
      type: 'status_change';
      createdAt: Date;
      actor: EntitySummary;
      task: TaskSummary;
      project: EntitySummary;
      fromStatus: TaskStatus;
      toStatus: TaskStatus;
    };

const compareDescStrings = (a: string, b: string): number => {
  if (a === b) return 0;
  return a < b ? 1 : -1;
};

const compareActivityCandidates = (a: ActivityCandidate, b: ActivityCandidate): number => {
  const timeDiff = b.createdAt.getTime() - a.createdAt.getTime();
  if (timeDiff !== 0) return timeDiff;

  const eventIdDiff = compareDescStrings(a.eventId, b.eventId);
  if (eventIdDiff !== 0) return eventIdDiff;

  const typeDiff = compareDescStrings(a.type, b.type);
  if (typeDiff !== 0) return typeDiff;

  const taskIdDiff = compareDescStrings(a.task._id.toString(), b.task._id.toString());
  if (taskIdDiff !== 0) return taskIdDiff;

  const actorIdDiff = compareDescStrings(a.actorId.toString(), b.actorId.toString());
  if (actorIdDiff !== 0) return actorIdDiff;

  return compareDescStrings(a.tieBreakDetail, b.tieBreakDetail);
};

export const getDashboard = asyncHandler(async (req, res) => {
  const callerId = currentUserId(req);

  const accessibleProjects = await Project.find(visibleTo(callerId)).select('_id name').lean();

  const projectById = new Map<string, EntitySummary>();
  for (const project of accessibleProjects) {
    projectById.set(project._id.toString(), {
      _id: project._id,
      name: project.name,
    });
  }

  const accessibleProjectIds = Array.from(projectById.values(), (project) => project._id);

  if (accessibleProjectIds.length === 0) {
    const emptyCounts: DashboardCounts = {
      projects: 0,
      tasks: 0,
      pending: 0,
      inProgress: 0,
      completed: 0,
      overdue: 0,
      assignedToMe: 0,
    };

    res.status(200).json({
      success: true,
      data: {
        counts: emptyCounts,
        assignedTasks: [],
        upcomingDeadlines: [],
        recentActivity: [],
      },
    });
    return;
  }

  const now = new Date();
  const upcomingWindow = resolveUpcomingDeadlineWindow(now, req.query.tz, req.query.tzOffset);

  const [
    countsRows,
    assignedTaskRows,
    upcomingDeadlineRows,
    commentActivityRows,
    statusChangeActivityRows,
  ] =
    await Promise.all([
      Task.aggregate<DashboardCountsAgg>([
        { $match: { project: { $in: accessibleProjectIds } } },
        {
          $group: {
            _id: null,
            tasks: { $sum: 1 },
            pending: { $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] } },
            inProgress: { $sum: { $cond: [{ $eq: ['$status', 'in-progress'] }, 1, 0] } },
            completed: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] } },
            overdue: {
              $sum: {
                $cond: [
                  {
                    $and: [
                      { $ne: ['$status', 'completed'] },
                      { $eq: [{ $type: '$dueDate' }, 'date'] },
                      {
                        $cond: [
                          {
                            $and: [
                              { $eq: [{ $hour: '$dueDate' }, 0] },
                              { $eq: [{ $minute: '$dueDate' }, 0] },
                              { $eq: [{ $second: '$dueDate' }, 0] },
                              { $eq: [{ $millisecond: '$dueDate' }, 0] },
                            ],
                          },
                          { $lt: ['$dueDate', upcomingWindow.dateOnlyStart] },
                          { $lt: ['$dueDate', now] },
                        ],
                      },
                    ],
                  },
                  1,
                  0,
                ],
              },
            },
            assignedToMe: { $sum: { $cond: [{ $eq: ['$assignee', callerId] }, 1, 0] } },
          },
        },
      ]),
      Task.aggregate<AssignedTaskAgg>([
        {
          $match: {
            project: { $in: accessibleProjectIds },
            assignee: callerId,
          },
        },
        {
          $addFields: {
            isCompleted: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] },
            isUndated: { $cond: [{ $eq: [{ $type: '$dueDate' }, 'date'] }, 0, 1] },
            normalizedDueDate: {
              $cond: [{ $eq: [{ $type: '$dueDate' }, 'date'] }, '$dueDate', null],
            },
          },
        },
        {
          $sort: {
            isCompleted: 1,
            isUndated: 1,
            normalizedDueDate: 1,
            createdAt: -1,
            _id: -1,
          },
        },
        { $limit: ASSIGNED_TASKS_LIMIT },
        {
          $project: {
            _id: 1,
            title: 1,
            status: 1,
            priority: 1,
            dueDate: '$normalizedDueDate',
            project: 1,
          },
        },
      ]),
      Task.aggregate<UpcomingDeadlineAgg>([
        {
          $match: {
            project: { $in: accessibleProjectIds },
            assignee: callerId,
            status: { $in: ['pending', 'in-progress'] },
            dueDate: {
              $type: 'date',
              $gte: upcomingWindow.broadLowerBound,
              $lt: upcomingWindow.broadUpperBound,
            },
          },
        },
        {
          $addFields: {
            isDateOnlyDueDate: {
              $and: [
                { $eq: [{ $hour: '$dueDate' }, 0] },
                { $eq: [{ $minute: '$dueDate' }, 0] },
                { $eq: [{ $second: '$dueDate' }, 0] },
                { $eq: [{ $millisecond: '$dueDate' }, 0] },
              ],
            },
          },
        },
        {
          $match: {
            $expr: {
              $cond: [
                '$isDateOnlyDueDate',
                {
                  $and: [
                    { $gte: ['$dueDate', upcomingWindow.dateOnlyStart] },
                    { $lte: ['$dueDate', upcomingWindow.dateOnlyEnd] },
                  ],
                },
                {
                  $and: [
                    { $gte: ['$dueDate', upcomingWindow.now] },
                    { $lt: ['$dueDate', upcomingWindow.timestampEndExclusive] },
                  ],
                },
              ],
            },
          },
        },
        {
          $addFields: {
            effectiveDueAt: {
              $cond: [
                '$isDateOnlyDueDate',
                { $add: ['$dueDate', upcomingWindow.dateOnlySortShiftMs] },
                '$dueDate',
              ],
            },
          },
        },
        {
          $sort: {
            effectiveDueAt: 1,
            dueDate: 1,
            createdAt: -1,
            _id: -1,
          },
        },
        { $limit: UPCOMING_DEADLINES_LIMIT },
        {
          $project: {
            _id: 1,
            title: 1,
            status: 1,
            priority: 1,
            dueDate: 1,
            project: 1,
          },
        },
      ]),
      Task.aggregate<CommentActivityAgg>([
        { $match: { project: { $in: accessibleProjectIds } } },
        { $project: { _id: 1, title: 1, project: 1 } },
        {
          $lookup: {
            from: Comment.collection.name,
            let: { taskId: '$_id' },
            pipeline: [
              { $match: { $expr: { $eq: ['$task', '$$taskId'] } } },
              { $sort: { createdAt: -1, _id: -1 } },
              { $limit: RECENT_ACTIVITY_LIMIT },
              { $project: { _id: 1, author: 1, content: 1, createdAt: 1 } },
            ],
            as: 'comments',
          },
        },
        { $unwind: '$comments' },
        { $sort: { 'comments.createdAt': -1, 'comments._id': -1 } },
        { $limit: RECENT_ACTIVITY_LIMIT },
        {
          $project: {
            _id: 0,
            eventId: '$comments._id',
            createdAt: '$comments.createdAt',
            actorId: '$comments.author',
            content: '$comments.content',
            task: { _id: '$_id', title: '$title' },
            projectId: '$project',
          },
        },
      ]),
      Task.aggregate<StatusChangeActivityAgg>([
        {
          $match: {
            project: { $in: accessibleProjectIds },
            'statusHistory.0': { $exists: true },
          },
        },
        { $project: { _id: 1, title: 1, project: 1, statusHistory: 1 } },
        { $unwind: '$statusHistory' },
        { $match: { 'statusHistory.createdAt': { $type: 'date' } } },
        {
          $sort: {
            'statusHistory.createdAt': -1,
            'statusHistory._id': -1,
            _id: -1,
            'statusHistory.changedBy': -1,
            'statusHistory.fromStatus': -1,
            'statusHistory.toStatus': -1,
          },
        },
        { $limit: RECENT_ACTIVITY_LIMIT },
        {
          $project: {
            _id: 0,
            eventId: '$statusHistory._id',
            createdAt: '$statusHistory.createdAt',
            actorId: '$statusHistory.changedBy',
            fromStatus: '$statusHistory.fromStatus',
            toStatus: '$statusHistory.toStatus',
            task: { _id: '$_id', title: '$title' },
            projectId: '$project',
          },
        },
      ]),
    ]);

  const countsRow = countsRows[0];
  const counts: DashboardCounts = {
    projects: accessibleProjectIds.length,
    tasks: countsRow?.tasks ?? 0,
    pending: countsRow?.pending ?? 0,
    inProgress: countsRow?.inProgress ?? 0,
    completed: countsRow?.completed ?? 0,
    overdue: countsRow?.overdue ?? 0,
    assignedToMe: countsRow?.assignedToMe ?? 0,
  };

  const assignedTasks: AssignedTaskItem[] = [];
  for (const task of assignedTaskRows) {
    const project = projectById.get(task.project.toString());
    if (!project) continue;

    assignedTasks.push({
      _id: task._id,
      title: task.title,
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate ?? null,
      project,
    });
  }

  const upcomingDeadlines: UpcomingDeadlineItem[] = [];
  for (const task of upcomingDeadlineRows) {
    const project = projectById.get(task.project.toString());
    if (!project) continue;

    upcomingDeadlines.push({
      _id: task._id,
      title: task.title,
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate,
      project,
    });
  }

  const activityCandidates: ActivityCandidate[] = [
    ...commentActivityRows.map((row) => ({
      type: 'comment' as const,
      eventId: row.eventId.toString(),
      createdAt: row.createdAt,
      actorId: row.actorId,
      task: row.task,
      projectId: row.projectId,
      content: row.content,
      tieBreakDetail: row.content,
    })),
    ...statusChangeActivityRows.map((row) => ({
      type: 'status_change' as const,
      eventId: row.eventId ? row.eventId.toString() : '',
      createdAt: row.createdAt,
      actorId: row.actorId,
      task: row.task,
      projectId: row.projectId,
      fromStatus: row.fromStatus,
      toStatus: row.toStatus,
      tieBreakDetail: `${row.fromStatus}:${row.toStatus}`,
    })),
  ];

  activityCandidates.sort(compareActivityCandidates);
  const topActivityCandidates = activityCandidates.slice(0, RECENT_ACTIVITY_LIMIT);

  const uniqueActorIds = Array.from(
    new Map(
      topActivityCandidates.map((item) => [item.actorId.toString(), item.actorId])
    ).values()
  );

  const actors =
    uniqueActorIds.length > 0
      ? await User.find({ _id: { $in: uniqueActorIds } }).select('_id name').lean()
      : [];

  const actorById = new Map<string, EntitySummary>(
    actors.map((actor) => [actor._id.toString(), { _id: actor._id, name: actor.name }])
  );

  const recentActivity: RecentActivityItem[] = [];
  for (const candidate of topActivityCandidates) {
    const project = projectById.get(candidate.projectId.toString());
    if (!project) continue;

    const actor = actorById.get(candidate.actorId.toString()) ?? {
      _id: candidate.actorId,
      name: 'Unknown User',
    };

    if (candidate.type === 'comment') {
      recentActivity.push({
        type: 'comment',
        createdAt: candidate.createdAt,
        actor,
        task: candidate.task,
        project,
        content: candidate.content,
      });
    } else {
      recentActivity.push({
        type: 'status_change',
        createdAt: candidate.createdAt,
        actor,
        task: candidate.task,
        project,
        fromStatus: candidate.fromStatus,
        toStatus: candidate.toStatus,
      });
    }
  }

  res.status(200).json({
    success: true,
    data: {
      counts,
      assignedTasks,
      upcomingDeadlines,
      recentActivity,
    },
  });
});
