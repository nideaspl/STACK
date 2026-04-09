async function closeGripper() {
    // Closes the robotic gripper
    await bot.setGripper(true);
}