import {
  Component,
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  signInWithGooglePopup,
  signOutFirebaseUser,
} from '../lib/firebase';

interface FirebaseContextValue {
  user: User | null;
  authReady: boolean;
  getToken: () => Promise<string | null>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  authError: string | null;
}

const FirebaseContext = createContext<FirebaseContextValue>({
  user: null,
  authReady: false,
  getToken: async () => null,
  signInWithGoogle: async () => undefined,
  signOut: async () => undefined,
  authError: null,
});

export function useFirebase() {
  return useContext(FirebaseContext);
}

interface BoundaryState {
  hasError: boolean;
  message: string;
}

export class FirebaseErrorBoundary extends Component<
  { children: ReactNode },
  BoundaryState
> {
  state: BoundaryState = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): BoundaryState {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto my-8 max-w-xl rounded-2xl border border-[#E4895E] bg-white p-6 text-[#1B2A31]">
          <h2 className="font-display text-lg font-bold text-[#12344E]">
            Something went wrong
          </h2>
          <p className="mt-2 text-sm text-[#68777A] break-words">
            {this.state.message}
          </p>
          <button
            type="button"
            onClick={() => this.setState({ hasError: false, message: '' })}
            className="mt-4 min-h-[40px] rounded-xl bg-[#12344E] px-4 py-2 text-xs font-semibold text-white"
          >
            Try Again
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function FirebaseProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);

      if (nextUser && nextUser.email && nextUser.emailVerified) {
        const userRef = doc(db, 'users', nextUser.uid);
        try {
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            const safeName = (nextUser.displayName || 'NIELIT User').slice(0, 120);
            const safeEmail = nextUser.email.slice(0, 254);
            await setDoc(userRef, {
              uid: nextUser.uid,
              email: safeEmail,
              displayName: safeName,
              branch: 'CSE',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        } catch (err) {
          try {
            handleFirestoreError(err, OperationType.WRITE, `users/${nextUser.uid}`);
          } catch (formatted) {
            setAuthError(
              formatted instanceof Error ? formatted.message : 'Profile sync error',
            );
          }
        }
      }
    });
    return () => unsubscribe();
  }, []);

  const getToken = async (): Promise<string | null> => {
    if (!auth.currentUser) return null;
    return auth.currentUser.getIdToken();
  };

  const signInWithGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithGooglePopup();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Google Sign-In could not complete.',
      );
    }
  };

  const signOut = async () => {
    setAuthError(null);
    await signOutFirebaseUser();
  };

  return (
    <FirebaseErrorBoundary>
      <FirebaseContext.Provider
        value={{ user, authReady, getToken, signInWithGoogle, signOut, authError }}
      >
        {children}
      </FirebaseContext.Provider>
    </FirebaseErrorBoundary>
  );
}
