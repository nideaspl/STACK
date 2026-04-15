/** 
    * Approach an object, turn on the LED, receive the object, verify the grasp, and perform a triangular motion if the grasp is successful.
    */
   
async function approach_grab_and_triangle_motion(object_name) {
    await bot.resetPosition();

    // Step 1: Approach and turn on LED
    await approach_target(object_name, 0.3);
    await set_led(true);

    // Step 2: Receive the object
    await receive_object(object_name, 0.3);

    // Step 3: Verify grasp
    const graspVerified = await verify_grasp(object_name, 0.2);
    if (graspVerified.success) {
        // Step 4: Perform triangular motion
        await triangular_motion();
    } else {
        console.log(`Failed to secure ${object_name}.`);
    }
}