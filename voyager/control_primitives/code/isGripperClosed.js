async function isGripperClosed() {
    // Returns true if the gripper is currently in a closed state
    return await bot.getPerception('isGripperClosed');
}