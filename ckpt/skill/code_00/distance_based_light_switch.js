/** 
  * A logical switch that checks the distance between a human and the robot, returning true if the human is within 0.3 meters, which can be used to control the LED or other actions.
  */
   
async function distance_based_light_switch() {
    // Function to get the distance to a human
    async function get_distance_to_human() {
        const distance = await bot.distanceBetweenObjects('robot', 'human');
        return distance;
    }

    // Check the distance and return a boolean for light control
    const distance = await get_distance_to_human();
    return distance !== -1 && distance < 0.3; // Assuming 0.3 meters as the threshold for turning on the LED
}