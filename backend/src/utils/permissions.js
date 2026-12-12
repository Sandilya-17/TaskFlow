const Team = require('../models/Team');

const sameId = (a, b) =>
  a != null && b != null && String(a) === String(b);

function normalizePermissionId(value) {
  if (value == null) return null;
  const id = String(value._id ?? value);
  return /^[a-fA-F0-9]{24}$/.test(id)
    ? id.toLowerCase()
    : null;
}

function permissionIdsMatch(a, b) {
  const first = normalizePermissionId(a);
  const second = normalizePermissionId(b);
  return first !== null && second !== null && first === second;
}

async function getTeamRole(teamId, userId) {
  if (!teamId || !userId) return null;

  const team = await Team.findById(teamId);
  if (!team) return null;

  if (permissionIdsMatch(team.owner, userId)) {
    return 'owner';
  }

  const member = team.members.find(
    m => permissionIdsMatch(m.user, userId)
  );

  return member ? member.role : null;
}

async function getProjectRole(project, userId) {
  if (!project) return null;

  if (project.team) {
    return getTeamRole(project.team, userId);
  }

  return permissionIdsMatch(project.owner, userId)
    ? 'owner'
    : null;
}

const permissions = {
  read: ['owner', 'admin', 'member', 'viewer'],
  write: ['owner', 'admin', 'member'],
  delete: ['owner', 'admin'],
  manage: ['owner', 'admin']
};

async function canAccessProject(project, userId, action) {
  const role = await getProjectRole(project, userId);
  return permissions[action]?.includes(role) || false;
}

module.exports = {
  getTeamRole,
  getProjectRole,
  canAccessProject
};
