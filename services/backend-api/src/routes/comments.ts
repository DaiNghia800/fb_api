import { Router, Request, Response, NextFunction } from 'express';
import { getComments } from '../facebook/comments';

const router = Router({ mergeParams: true });

router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { postId } = req.params;
    if (!postId) {
      return res.status(400).json({
        success: false,
        error: { code: 400, message: 'postId is required' },
        timestamp: new Date().toISOString()
      });
    }

    const data = await getComments(postId);
    res.json({
      success: true,
      data,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
});

export default router;
