/** 
    * Measures the distance between the robot and a human hand without any verbal feedback.
    */
   
async function check_distance_to_hand() {
    const distance = await bot.distanceBetweenObjects('robot', 'hand');
    return distance;
}