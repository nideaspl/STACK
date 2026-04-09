async function setEndEffectorPosition(x, y, z) {
    // Moves the gripper to absolute coordinates (x, y, z)
    await bot.move(x, y, z);
}