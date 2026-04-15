/**
 * Control gripper state.
 */
async function set_gripper(state) {
    if (state === "open") await bot.openGripper();
    if (state === "close") await bot.closeGripper();
}
