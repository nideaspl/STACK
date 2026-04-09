async function handGestureType() {
    // Returns string: 'none', 'open_palm', 'fist', 'thumbs_up', 'stop'
    return await bot.getPerception('handGestureType');
}