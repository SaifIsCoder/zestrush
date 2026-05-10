import { Router, type IRouter } from "express";
import healthRouter  from "./health";
import menuRouter    from "./menu";
import ordersRouter  from "./orders";
import contactRouter from "./contact";
import chatRouter    from './chat';
import authRouter    from "./auth";

const router: IRouter = Router();

router.use(healthRouter);
router.use(menuRouter);
router.use(ordersRouter);
router.use(contactRouter);
router.use(authRouter);
router.use('/chat', chatRouter);

export default router;
