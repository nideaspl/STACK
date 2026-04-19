/** 
    * Counts down from 3 to 1 with a delay between each number.
    */
   
async function countdown_3_2_1() {
    console.log("3");
    await sleep(1000);
    console.log("2");
    await sleep(1000);
    console.log("1");
    await sleep(1000);
}