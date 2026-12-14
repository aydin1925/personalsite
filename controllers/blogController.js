// controllers/blogController.js

const Post = require('../models/Post');

exports.list = async (req, res) => {
    const posts = await Post.getAllPublished(); 
    res.render('pages/blog/list', {
        title: 'Blog',
        posts
    });
}

exports.detail = async (req, res) => {
    const slug = req.params.slug;
    const post = await Post.findBySlug(slug);
    if(!post) {
        res.status(404).send('Yazı bulunamadı');
        return;
    }
    else {
        res.render('pages/blog/detail', {
            title: post.title,
            post
        });
    }
};