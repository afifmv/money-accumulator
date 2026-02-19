import { db, auth } from "../firebaseConfig";
import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  deleteDoc,
  doc,
  writeBatch,
} from "firebase/firestore";

export interface Expense {
  id?: string;
  userId?: string;
  type: "expense" | "saving";
  isRecurring?: boolean; // We have the interface...
  category: string;
  description: string;
  amount: number;
  date: Date;
  calculatedValues: {
    nasdaq: number;
    sp500: number;
    gold: number;
    bitcoin: number;
  };
}

export const addExpenseToDb = async (expense: Omit<Expense, "id">) => {
  if (!auth.currentUser) throw new Error("No user logged in");

  try {
    const docRef = await addDoc(collection(db, "expenses"), {
      ...expense,
      userId: auth.currentUser.uid,
      date: new Date(), // Firestore Timestamp
    });
    return docRef.id;
  } catch (e) {
    console.error("Error adding document: ", e);
    throw e;
  }
};

export const getExpensesFromDb = async () => {
  if (!auth.currentUser) return [];

  const expensesList: Expense[] = [];
  try {
    const q = query(
      collection(db, "expenses"),
      where("userId", "==", auth.currentUser.uid),
      orderBy("date", "desc")
    );

    const querySnapshot = await getDocs(q);

    querySnapshot.forEach((doc) => {
      const data = doc.data();
      expensesList.push({
        id: doc.id,
        type: data.type || "expense",

        // --- THIS WAS MISSING ---
        isRecurring: data.isRecurring || false,
        // ------------------------

        category: data.category,
        description: data.description,
        amount: data.amount,
        calculatedValues: data.calculatedValues || {
          nasdaq: data.amount,
          sp500: data.amount,
          gold: data.amount,
          bitcoin: data.amount,
        },
        date: data.date.toDate ? data.date.toDate() : new Date(data.date),
      });
    });
    return expensesList;
  } catch (e) {
    console.error("Error fetching documents: ", e);
    return [];
  }
};

export const deleteExpenseFromDb = async (id: string) => {
  await deleteDoc(doc(db, "expenses", id));
};

export const deleteAllUserData = async () => {
  if (!auth.currentUser) return;
  const q = query(
    collection(db, "expenses"),
    where("userId", "==", auth.currentUser.uid)
  );
  const snapshot = await getDocs(q);
  const batch = writeBatch(db);
  snapshot.docs.forEach((doc) => {
    batch.delete(doc.ref);
  });
  await batch.commit();
};
