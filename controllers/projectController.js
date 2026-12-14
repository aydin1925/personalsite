// controllers/projectController
// Modeli import et
const Project = require('../models/Project');

exports.list = async (req, res) => {
    const projects = await Project.getAllVisible();
    res.render('pages/projects/list', {
        title: 'Projeler',
        projects
    });
};

exports.detail = async (req, res) => {
    const slug = req.params.slug;
    const project = await Project.findBySlug(slug);
    if (!project) return res.status(404).send('Proje bulunamadı.');

    // Bu projeye bagli skill'ler
    const skills = await Project.getSkills(project.id);

    res.render('pages/projects/detail', {
        title: project.title,
        project,
        skills
    });
};