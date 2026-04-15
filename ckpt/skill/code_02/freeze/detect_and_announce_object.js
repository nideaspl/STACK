/** 
    * Continuously checks for the presence of a specified object and announces its detection when found.
    */
   
async function detect_and_announce_object(object_name) {
    await bot.resetPosition();
    await bot.startMonitoringObjects(object_name, "robot");

    while (true) {
        const distance = await bot.distanceBetweenObjects(object_name, "robot");
        if (distance !== null && distance < 0.5) { // Assuming detection within 0.5 meters
            await bot.speakToHuman(`${object_name} detected.`);
            break;
        }
        await sleep(1000); // Wait for 1 second before checking again
    }
}