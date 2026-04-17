/** 
    * Perform a horizontal triangular motion for a specified number of iterations with parameterized amplitude and speed.
    */
   
async function triangular_motion_iterations(amplitude, speed, iterations) {
    for (let i = 0; i < iterations; i++) {
        await triangular_motion(amplitude, speed);
    }
}