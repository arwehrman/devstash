import { z } from "zod";

// The wanted state, not "flip it", so an outdated tab or a double click can't save the opposite.
export const IS_FAVORITE_SCHEMA = z.boolean({ message: "Choose a valid favorite state" });
