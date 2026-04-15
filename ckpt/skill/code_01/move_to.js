/**
 * Move robot to absolute position.
 */
async function move_to(x, y, z) {
    await bot.moveTo(x, y, z);
}
