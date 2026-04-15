/** 
    * Measures the distance between the robot and a human without any verbal feedback.
    */
   
async function get_distance_to_human() {
    const distance = await bot.distanceBetweenObjects('robot', 'human');
    return distance;
}