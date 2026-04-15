/** 
    * Move the robot relative to its current position with specified speed.
    */
   
async function move_relative(dx = 0, dy = 0, dz = 0) {
    await bot.move(dx, dy, dz, 0.25);
}