/**
 * @file 数据库表关系定义（Drizzle ORM）
 *
 * 声明表与表之间的关联关系，供 Drizzle 关系查询 API 使用。
 * 当前仅引用 health_check 表，无跨表关系。
 */
import { relations } from "drizzle-orm/relations";
import { healthCheck } from "./schema";

