import prisma from '../db/prisma.js';
import formidable from 'formidable';

// Página inicial com listagem de pins (paginação + ordenação)
export async function getHome(req, res) {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 12;
    const orderBy = req.query.orderBy || 'date'; // 'date' ou 'likes'
    const skip = (page - 1) * limit;
    
    try {
        // Define ordenação
        let orderConfig;
        if (orderBy === 'likes') {
            orderConfig = {
                likes: {
                    _count: 'desc'
                }
            };
        } else {
            orderConfig = { createdAt: 'desc' };
        }
        
        // Busca pins com contagem de likes
        const [pins, totalCount] = await Promise.all([
            prisma.pin.findMany({
                skip,
                take: limit,
                orderBy: orderConfig,
                include: {
                    user: {
                        select: { id: true, name: true, email: true }
                    },
                    _count: {
                        select: { likes: true }
                    },
                    likes: req.session.userId ? {
                        where: { userId: req.session.userId },
                        select: { id: true }
                    } : false
                }
            }),
            prisma.pin.count()
        ]);
        
        // Formata pins para a view
        const formattedPins = pins.map(pin => ({
            ...pin,
            likesCount: pin._count.likes,
            isLiked: pin.likes && pin.likes.length > 0
        }));
        
        const totalPages = Math.ceil(totalCount / limit);
        
        res.render('home', {
            pins: formattedPins,
            pagination: {
                page,
                limit,
                totalPages,
                totalCount,
                hasNext: page < totalPages,
                hasPrev: page > 1
            },
            orderBy
        });
    } catch (error) {
        console.error('Erro ao buscar pins:', error);
        res.render('home', { 
            pins: [], 
            pagination: { page: 1, limit: 12, totalPages: 0, totalCount: 0, hasNext: false, hasPrev: false },
            orderBy: 'date'
        });
    }
}

// Página de publicação
export function getPublish(req, res) {
    res.render('publish', { error: null });
}

// Processar publicação
export async function postPublish(req, res) {
    if (!req.session.userId) {
        return res.redirect('/login');
    }
    
    const form = formidable({
        uploadDir: "./public/uploads",
        createDirsFromUploads: true,
        keepExtensions: true
    });
    
    form.parse(req, async (err, fields, files) => {
        if (err) {
            console.error('Erro no upload:', err);
            return res.render('publish', { error: 'Erro ao fazer upload da imagem' });
        }
        
        try {
            const title = fields.title ? fields.title[0] : '';
            const description = fields.description ? fields.description[0] : '';
            const link = fields.link ? fields.link[0] : '';
            const image = files.imagem ? files.imagem[0].newFilename : null;
            
            if (!image || !title) {
                return res.render('publish', { error: 'Título e imagem são obrigatórios' });
            }
            
            await prisma.pin.create({
                data: {
                    title,
                    description: description || null,
                    image,
                    link: link || null,
                    userId: req.session.userId
                }
            });
            
            res.redirect('/');
        } catch (error) {
            console.error('Erro ao criar pin:', error);
            res.render('publish', { error: 'Erro ao publicar. Tente novamente.' });
        }
    });
}

// Like/Unlike pin
export async function toggleLike(req, res) {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Não autenticado' });
    }
    
    const pinId = parseInt(req.params.id);
    
    if (!pinId) {
        return res.status(400).json({ error: 'ID do pin inválido' });
    }
    
    try {
        // Verifica se já deu like
        const existingLike = await prisma.like.findUnique({
            where: {
                userId_pinId: {
                    userId: req.session.userId,
                    pinId
                }
            }
        });
        
        if (existingLike) {
            // Remove o like
            await prisma.like.delete({
                where: { id: existingLike.id }
            });
        } else {
            // Adiciona o like
            await prisma.like.create({
                data: {
                    userId: req.session.userId,
                    pinId
                }
            });
        }
        
        // Retorna a nova contagem
        const likesCount = await prisma.like.count({
            where: { pinId }
        });
        
        res.json({ 
            success: true, 
            isLiked: !existingLike,
            likesCount 
        });
    } catch (error) {
        console.error('Erro ao processar like:', error);
        res.status(500).json({ error: 'Erro ao processar like' });
    }
}

// Deletar pin (apenas o dono pode deletar)
export async function deletePin(req, res) {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Não autenticado' });
    }
    
    const pinId = parseInt(req.params.id);
    
    try {
        const pin = await prisma.pin.findUnique({
            where: { id: pinId }
        });
        
        if (!pin) {
            return res.status(404).json({ error: 'Pin não encontrado' });
        }
        
        if (pin.userId !== req.session.userId) {
            return res.status(403).json({ error: 'Sem permissão para deletar este pin' });
        }
        
        await prisma.pin.delete({
            where: { id: pinId }
        });
        
        res.json({ success: true });
    } catch (error) {
        console.error('Erro ao deletar pin:', error);
        res.status(500).json({ error: 'Erro ao deletar pin' });
    }
}
