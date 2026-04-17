/**
 * Move robot relative to current pose at a speed.
 */
async function move_relative(x = 0, y = 0, z = 0) {
    await bot.move(x, y, z, 0.25);
}
