import { inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

// export interface Machine {
//      machineId: number;
//      name: string;
//      price: number;
// }

@Injectable({
     providedIn: 'root'
})
export class MachineService {
     private apiUrl = 'https://localhost:7187/api/machines'; // <-- This matches your swagger launch URL
     private sellMachineApiUrl = 'https://localhost:7187/api/sellMachine/sell-machine';
     private buyMachineApiUrl = 'https://localhost:7187/api/buyMachine/buy-machine';
     private loginApiUrl = 'https://localhost:7187/api/AdminUsers/authenticate';

     constructor(private http: HttpClient) { }

     getMachines(): Observable<any[]> {
          return this.http.get<any[]>(this.apiUrl);
     }

     createMachine(formData: FormData): Observable<any> {
          return this.http.post(this.apiUrl, formData);
     }

     sellMachine(machineData: any): Observable<any> {
          return this.http.post(this.sellMachineApiUrl, machineData);
     }

     buyMachine(data: any): Observable<any> {
          return this.http.post(this.buyMachineApiUrl, data);
     }

     updateMachine(id: number, formData: FormData): Observable<any> {
          return this.http.put(`${this.apiUrl}/${id}`, formData);
     }

     deleteMachine(id: number): Observable<any> {
          return this.http.delete(`${this.apiUrl}/${id}`);
     }

     login(data: any) {
          return this.http.post(this.loginApiUrl, data);
     }
}

