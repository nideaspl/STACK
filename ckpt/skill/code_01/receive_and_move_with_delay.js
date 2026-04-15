/** 
    * Receive an object from a human, wait for a specified delay, move 10 cm forward, and release the object.
    */
   
async function receive_and_move_with_delay(object_name, delay_ms) {
    await bot.resetPosition();
    await receive_object(object_name, 0.2);
    await sleep(delay_ms); // Wait for the specified delay
    await move_relative(100, 0, 0); // Move 10 cm forward
    await set_gripper("open");
}