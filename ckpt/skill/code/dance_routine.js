/** 
    * A dance routine that incorporates LED lights, sound, movements, and interaction with humans, creating a rhythmic performance.
    */
   
async function dance_routine() {
    await bot.resetPosition();

    // Step 1: Interaction with humans
    await bot.speakToHuman("Hello! Get ready for a dance show.");
    await sleep(2000);

    // Step 2: LED Light Show
    await bot.turnOnLED();
    await bot.speakToHuman("Enjoy the light show!");
    await sleep(3000);
    await bot.turnOffLED();

    // Step 3: Sound and Movement
    await bot.speakToHuman("Let's dance!");
    await triangular_motion(); // Horizontal triangular motion
    await sleep(1000);
    await vertical_circular_motion(); // Vertical circular motion
    await sleep(1000);

    // Step 4: Human Interaction
    await bot.speakToHuman("Now, let's interact!");
    await sleep(2000);
    await mimic_hand_gesture_200_times(); // Mimic hand gestures
    await sleep(2000);

    // End of Dance
    await bot.speakToHuman("Thank you for watching!");
}