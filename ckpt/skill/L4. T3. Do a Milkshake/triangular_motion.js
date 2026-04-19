/** 
    * Perform a slower triangular motion horizontally for a specified duration.
    */
   
async function triangular_motion(duration) {
    const startTime = Date.now();
    const triangleSide = 50; // 50 mm or 5 cm
    const speed = 0.25; // Slower speed

    while (Date.now() - startTime < duration * 1000) {
        await bot.move(triangleSide, 0, 0, speed); // Move forward
        await bot.move(-triangleSide / 2, triangleSide, 0, speed); // Move diagonally left
        await bot.move(-triangleSide / 2, -triangleSide, 0, speed); // Move diagonally right
    }

    await bot.speakToHuman("Triangular motion completed.");
}