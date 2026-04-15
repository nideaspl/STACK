/** 
    * Measures and reports the distance between the robot and a cup.
    */
   
async function check_distance_to_cup() {
    const distance = await bot.distanceBetweenObjects('robot', 'cup');
    await bot.speakToHuman(`The distance to the cup is ${distance} m.`);
    return distance;
}