import { Component, Inject, OnInit, PLATFORM_ID } from '@angular/core';
import { CommonModule, isPlatformBrowser } from '@angular/common';
import { Router, NavigationEnd, RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { MachineService } from './services/machine.service';


@Component({
     selector: 'app-root',
     templateUrl: './app.component.html',
     standalone: true,
     imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive, ReactiveFormsModule],
     styleUrls: ['./app.component.css'],
})
export class AppComponent {


     text1 = "🚀 Welcome to my website! This is the first scrolling text.";
     text2 = "✨ Enjoy seamless scrolling experience with Angular!";
     activeText = 1;
     animate = true;



     title = 'Pressnix Machines';
     navbarOpen = false;
     activeFragment: string | null = null;
     showLoginModal = false;
     loginForm: FormGroup;
     isLoggedIn = false;
     username: string | null = null;

     private isBrowser: boolean;


     constructor(private router: Router,
          private fb: FormBuilder,
          private machineService: MachineService,
          @Inject(PLATFORM_ID) private platformId: Object) {
          this.isBrowser = isPlatformBrowser(this.platformId);

          this.router.events.subscribe(event => {
               if (event instanceof NavigationEnd) {
                    const fragmentMatch = event.urlAfterRedirects.match(/#(.+)$/);
                    this.activeFragment = fragmentMatch ? fragmentMatch[1] : null;
               }
          });
          this.loginForm = this.fb.group({
               UsernameOrEmail: ['', Validators.required],
               Password: ['', Validators.required]
          });
     }

     toggleNavbar() {
          this.navbarOpen = !this.navbarOpen;
     }

     setFragment(fragment: string) {
          this.activeFragment = fragment;
     }

     openLoginModal() {
          this.showLoginModal = true;
          this.loginForm.reset();
     }

     closeLoginModal() {
          this.showLoginModal = false;
     }

     submitLogin() {
          if (this.loginForm.invalid) {
               this.loginForm.markAllAsTouched();
               return;
          }
          this.machineService.login(this.loginForm.value).subscribe({
               next: (res: any) => {
                    if (res.token) {
                         sessionStorage.setItem('jwtToken', res.token);
                         sessionStorage.setItem('username', res.username);
                         this.isLoggedIn = true;
                         this.username = res.username;
                         this.closeLoginModal();
                         window.location.reload();
                    }
               },
               error: () => {
                    alert('Login failed. Please check your credentials.');
               }
          });
     }

     logout() {
          sessionStorage.removeItem('jwtToken');
          sessionStorage.removeItem('username');
          this.isLoggedIn = false;
          this.username = null;
          window.location.reload();
     }

     ngOnInit() {
          this.startTicker();

          if (this.isBrowser) {
               this.setScrollStart();
               window.addEventListener('resize', () => this.setScrollStart());

               const token = sessionStorage.getItem('jwtToken');
               if (token) {
                    this.isLoggedIn = true;
                    this.username = sessionStorage.getItem('username');
               }
          }
     }

     startTicker() {
          this.animate = true;
     }

     setScrollStart() {
          if (!this.isBrowser) return; // prevent execution on server

          const width = window.innerWidth;
          let scrollValue = '600%'; // default for desktop

          if (width < 768) scrollValue = '200%';   // mobile
          else if (width < 1024) scrollValue = '300%'; // tablet

          document.documentElement.style.setProperty('--scroll-start', scrollValue);
     }


     onAnimationEnd() {
          this.animate = false;

          // Switch text after animation ends
          setTimeout(() => {
               this.activeText = this.activeText === 1 ? 2 : 1;
               this.animate = true;
          }, 50); // tiny delay so animation restarts cleanly
     }
}
