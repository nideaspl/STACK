/** 
    * Perform a horizontal triangular motion with parameterized amplitude and speed.
    */
   
async function triangular_motion(amplitude, speed) {
    const side_length = amplitude * 10; // Convert cm to mm
    const height = Math.sqrt(3) / 2 * side_length; // Height of an equilateral triangle

    // Move forward
    await bot.move(side_length, 0, 0, speed);
    await sleep(1000);

    // Move diagonally left
    await bot.move(-0.5 * side_length, height, 0, speed);
    await sleep(1000);

    // Move diagonally right back to start
    await bot.move(-0.5 * side_length, -height, 0, speed);
    await sleep(1000);
}