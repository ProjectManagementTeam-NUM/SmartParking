# Entry point. Ctrl-C in the REPL stops the loop; any other crash resets the board.
import time

import machine

try:
    from app import App
    App().run()
except KeyboardInterrupt:
    print("stopped")
except Exception as e:
    import sys
    sys.print_exception(e)
    print("fatal error, reset in 5 s")
    time.sleep(5)
    machine.reset()
