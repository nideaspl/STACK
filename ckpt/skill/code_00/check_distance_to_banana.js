/** 
    * Measures and reports the distance between the robot and a banana.
    */
   
async function check_distance_to_banana() {
    const distance = await bot.distanceBetweenObjects('robot', 'banana');
    await bot.speakToHuman(`The distance to the banana is ${distance} m.`);
    return distance;
}