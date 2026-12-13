const crypto = require("crypto");
const Group = require("../models/Group");

// Create a new group
const createGroup = async (req, res) => {
  try {
    const { name } = req.body;
    const memberName = req.user.name;

    if (!name?.trim() || !memberName?.trim()) {
      return res.status(400).json({
        message: "Group name and member name are required",
      });
    }

    const inviteCode = crypto.randomBytes(16).toString("hex");

    const group = await Group.create({
      name: name.trim(),
      inviteCode,
      members: [
        {
          name: memberName,
          user: req.user._id,
        },
      ],
    });

    const creator = group.members[0];

    return res.status(201).json({
      message: "Group created successfully",
      group: {
        id: group._id,
        name: group.name,
        inviteCode: group.inviteCode,
      },
      member: {
        id: creator._id,
        name: creator.name,
      },
    });
  } catch (error) {
    console.error("Create group error:", error);

    return res.status(500).json({
      message: "Failed to create group",
    });
  }
};

// Join an existing group
const joinGroup = async (req, res) => {
  try {
    const { inviteCode } = req.body;
    const memberName = req.user.name;

    if (!inviteCode?.trim() || !memberName?.trim()) {
      return res.status(400).json({
        message: "Invite code and member name are required",
      });
    }

    const group = await Group.findOne({
      inviteCode: inviteCode.trim(),
    });

    if (!group) {
      return res.status(404).json({
        message: "Invalid invite code",
      });
    }

    const member = {
      name: memberName.trim(),
    };

    group.members.push({
      name: memberName,
      user: req.user._id,
    });
    await group.save();

    const joinedMember = group.members[group.members.length - 1];

    return res.status(200).json({
      message: "Joined group successfully",
      group: {
        id: group._id,
        name: group.name,
        inviteCode: group.inviteCode,
      },
      member: {
        id: joinedMember._id,
        name: joinedMember.name,
      },
    });
  } catch (error) {
    console.error("Join group error:", error);

    return res.status(500).json({
      message: "Failed to join group",
    });
  }
};

// Get group details
const getGroupDetails = async (req, res) => {
  try {
    const { groupId } = req.params;

    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({
        message: "Group not found",
      });
    }

    const isMember = group.members.some(
      (member) => member.user?.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({
        message: "You are not authorized to access this group",
      });
    }

    if (!group) {
      return res.status(404).json({
        message: "Group not found",
      });
    }

    return res.status(200).json({
      message: "Group fetched successfully",
      group: {
        id: group._id,
        name: group.name,
        inviteCode: group.inviteCode,
        members: group.members.map((member) => ({
          id: member._id,
          name: member.name,
        })),
        createdAt: group.createdAt,
      },
    });
  } catch (error) {
    console.error("Get group error:", error);

    return res.status(500).json({
      message: "Failed to fetch group",
    });
  }
};

const claimMembership = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { inviteCode, memberId } = req.body;

    if (!inviteCode || !memberId) {
      return res.status(400).json({
        message: "Invite code and member ID are required",
      });
    }

    const group = await Group.findById(groupId);

    if (!group || group.inviteCode !== inviteCode) {
      return res.status(404).json({
        message: "Invalid group or invite code",
      });
    }

    const member = group.members.id(memberId);

    if (!member) {
      return res.status(404).json({
        message: "Group member not found",
      });
    }

    if (
      member.name.trim().toLowerCase() !== req.user.name.trim().toLowerCase()
    ) {
      return res.status(403).json({
        message: "Your account name does not match this member",
      });
    }

    if (member.user) {
      if (member.user.toString() === req.user._id.toString()) {
        return res.status(200).json({
          message: "Membership already linked to your account",
        });
      }

      return res.status(409).json({
        message: "This membership is already linked to another account",
      });
    }

    const alreadyLinked = group.members.some(
      (item) => item.user?.toString() === req.user._id.toString()
    );

    if (alreadyLinked) {
      return res.status(409).json({
        message: "Your account is already linked to this group",
      });
    }

    member.user = req.user._id;

    await group.save();

    return res.status(200).json({
      message: "Existing membership linked successfully",
      member: {
        id: member._id,
        name: member.name,
        userId: member.user,
      },
      group: {
        id: group._id,
        name: group.name,
      },
    });
  } catch (error) {
    console.error("Claim membership error:", error);

    return res.status(500).json({
      message: "Failed to link membership",
    });
  }
};

const getMyGroups = async (req, res) => {
  try {
    const groups = await Group.find({
      "members.user": req.user._id,
    }).select("name members createdAt");

    const myGroups = groups.map((group) => {
      const myMembership = group.members.find(
        (member) => member.user?.toString() === req.user._id.toString()
      );

      return {
        id: group._id,
        name: group.name,
        createdAt: group.createdAt,
        myMemberId: myMembership?._id,
        members: group.members.map((member) => ({
          id: member._id,
          name: member.name,
        })),
      };
    });

    return res.status(200).json({
      count: myGroups.length,
      groups: myGroups,
    });
  } catch (error) {
    console.error("Get my groups error:", error);
    return res.status(500).json({
      message: "Failed to fetch your groups",
    });
  }
};

module.exports = {
  createGroup,
  joinGroup,
  getGroupDetails,
  claimMembership,
  getMyGroups,
};
