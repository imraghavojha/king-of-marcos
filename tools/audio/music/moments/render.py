import sys
import score

if __name__ == '__main__':
    for name in sys.argv[1:] or [n for n in vars(score) if not n.startswith('_') and callable(getattr(score,n)) and n != 'Score']:
        getattr(score, name)().finish()
