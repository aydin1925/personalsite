// env dahil et
require('dotenv').config();

// Post nesnesi oluştur
const Post = require('../models/Post');

async function test() {
    const posts = await Post.getRecent(3);
    console.log(`${posts.length} yazı bulundu: `);
    console.log(posts);
}

test();